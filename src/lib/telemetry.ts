import { useCallback, useEffect, useRef, useState } from 'react';
import { findNearbyFuelStation, haversineKm, type Coords, type FuelStation } from './fuel';

export const TRIP_START_KMH = 22;
export const TRIP_STOP_KMH = 3;
export const STATIONARY_MS = 3 * 60 * 1000;
export const STATION_RADIUS_M = 80;
export const MIN_TRIP_KM = 0.3;

export interface TripCandidate {
  distanceKm: number;
  startTime: string;
  endTime: string;
}

export interface TelemetryOptions {
  enabled: boolean;
  onTripDetected?: (trip: TripCandidate) => void;
  onStationDetected?: (station: FuelStation) => void;
}

export type GpsTelemetry = TelemetryState & { resetStationPrompt: () => void };

export interface TelemetryState {
  supported: boolean;
  watching: boolean;
  position: Coords | null;
  speedKmh: number;
  accuracyM: number | null;
  tripActive: boolean;
  distanceKm: number;
  error: string | null;
}

interface TripBuffer {
  startTime: number;
  lastCoords: Coords | null;
  distance: number;
  stationarySince: number | null;
}

/**
 * Foreground / installed-PWA GPS engine.
 * - Starts a trip above 22 km/h (filters walking), accumulates Haversine distance.
 * - Closes the trip after 3 minutes below 3 km/h and hands back the distance.
 * - While stationary without a trip, polls Overpass for a fuel station within 80 m.
 * Browser background throttling can pause watchPosition; the app is explicit
 * about that limitation in the consent panel.
 */
export function useGpsTelemetry({
  enabled,
  onTripDetected,
  onStationDetected,
}: TelemetryOptions): GpsTelemetry {
  const [state, setState] = useState<TelemetryState>({
    supported: typeof navigator !== 'undefined' && 'geolocation' in navigator,
    watching: false,
    position: null,
    speedKmh: 0,
    accuracyM: null,
    tripActive: false,
    distanceKm: 0,
    error: null,
  });

  const tripRef = useRef<TripBuffer | null>(null);
  const lastFixRef = useRef<{ coords: Coords; time: number } | null>(null);
  const stationaryRef = useRef<number | null>(null);
  const stationPromptedRef = useRef(false);
  const lastStationCheckRef = useRef(0);
  const onTripRef = useRef(onTripDetected);
  const onStationRef = useRef(onStationDetected);

  useEffect(() => {
    onTripRef.current = onTripDetected;
  }, [onTripDetected]);

  useEffect(() => {
    onStationRef.current = onStationDetected;
  }, [onStationDetected]);

  const resetStationPrompt = useCallback(() => {
    stationPromptedRef.current = false;
  }, []);

  const finishTrip = useCallback(() => {
    const buffer = tripRef.current;
    if (!buffer) return;
    const distance = Math.round(buffer.distance * 10) / 10;
    tripRef.current = null;
    stationaryRef.current = null;
    setState((prev) => ({ ...prev, tripActive: false, distanceKm: 0 }));
    if (distance >= MIN_TRIP_KM) {
      onTripRef.current?.({
        distanceKm: distance,
        startTime: new Date(buffer.startTime).toISOString(),
        endTime: new Date().toISOString(),
      });
    }
  }, []);

  useEffect(() => {
    if (!enabled || typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setState((prev) => ({ ...prev, watching: false }));
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const coords: Coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        const now = Date.now();
        const previousFix = lastFixRef.current;
        let speedKmh =
          typeof position.coords.speed === 'number' && position.coords.speed >= 0
            ? position.coords.speed * 3.6
            : 0;

        if (!speedKmh && previousFix) {
          const seconds = Math.max(1, (now - previousFix.time) / 1000);
          const km = haversineKm(previousFix.coords, coords);
          speedKmh = (km / seconds) * 3600;
        }

        // Ignore implausible jumps from GPS drift.
        if (previousFix && haversineKm(previousFix.coords, coords) > 2) {
          speedKmh = 0;
        }

        const trip = tripRef.current;
        if (speedKmh > TRIP_START_KMH) {
          if (!trip) {
            tripRef.current = {
              startTime: now,
              lastCoords: coords,
              distance: 0,
              stationarySince: null,
            };
            stationaryRef.current = null;
            setState((prev) => ({ ...prev, tripActive: true, distanceKm: 0 }));
          } else {
            if (trip.lastCoords) {
              const step = haversineKm(trip.lastCoords, coords);
              if (step < 2) trip.distance += step;
            }
            trip.lastCoords = coords;
            trip.stationarySince = null;
            setState((prev) => ({
              ...prev,
              tripActive: true,
              distanceKm: Math.round(trip.distance * 10) / 10,
            }));
          }
          stationaryRef.current = null;
        } else if (speedKmh < TRIP_STOP_KMH) {
          if (trip) {
            if (trip.stationarySince === null) trip.stationarySince = now;
            trip.lastCoords = coords;
            if (now - trip.stationarySince >= STATIONARY_MS) {
              finishTrip();
            }
          } else {
            if (stationaryRef.current === null) stationaryRef.current = now;
          }
        } else {
          stationaryRef.current = null;
          if (trip) trip.stationarySince = null;
        }

        if (
          !tripRef.current &&
          stationaryRef.current !== null &&
          now - stationaryRef.current >= STATIONARY_MS &&
          !stationPromptedRef.current &&
          now - lastStationCheckRef.current > 60_000
        ) {
          lastStationCheckRef.current = now;
          stationPromptedRef.current = true;
          void findNearbyFuelStation(coords, STATION_RADIUS_M).then((stations) => {
            if (stations.length) onStationRef.current?.(stations[0]);
            else stationPromptedRef.current = false;
          });
        }

        lastFixRef.current = { coords, time: now };
        setState((prev) => ({
          ...prev,
          watching: true,
          position: coords,
          speedKmh: Math.round(speedKmh),
          accuracyM: position.coords.accuracy ?? null,
          error: null,
        }));
      },
      (error) => {
        setState((prev) => ({
          ...prev,
          watching: false,
          error:
            error.code === error.PERMISSION_DENIED
              ? 'Location permission denied. Enable it in browser settings.'
              : error.message || 'Location unavailable.',
        }));
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 },
    );

    const tick = window.setInterval(() => {
      const buffer = tripRef.current;
      if (buffer?.stationarySince && Date.now() - buffer.stationarySince >= STATIONARY_MS) {
        finishTrip();
      }
    }, 15_000);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      window.clearInterval(tick);
      lastFixRef.current = null;
      tripRef.current = null;
      stationaryRef.current = null;
      setState((prev) => ({ ...prev, watching: false, tripActive: false, distanceKm: 0 }));
    };
  }, [enabled, finishTrip]);

  return { ...state, resetStationPrompt };
}
