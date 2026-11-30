import type { FuelLog } from './types';

export interface Coords {
  lat: number;
  lng: number;
}

export interface ConsumptionPoint {
  label: string;
  l100: number;
  pricePerLiter: number;
  mileage: number;
  date: string;
}

/** Real-world consumption between two full-to-full refuels. */
export function consumptionL100(liters: number, distanceKm: number) {
  if (!Number.isFinite(liters) || !Number.isFinite(distanceKm) || distanceKm <= 0) return 0;
  return (liters / distanceKm) * 100;
}

export function haversineKm(a: Coords, b: Coords) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const metersBetween = (a: Coords, b: Coords) => haversineKm(a, b) * 1000;

export function consumptionSeries(logs: FuelLog[]): ConsumptionPoint[] {
  const sorted = [...logs].sort((a, b) => a.mileage - b.mileage);
  const points: ConsumptionPoint[] = [];
  let previousFull: FuelLog | null = null;

  for (const log of sorted) {
    if (log.is_full_tank && previousFull) {
      const distance = log.mileage - previousFull.mileage;
      if (distance > 20) {
        points.push({
          label: new Date(log.date).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
          }),
          l100: Math.round(consumptionL100(log.liters, distance) * 10) / 10,
          pricePerLiter: log.price_per_liter,
          mileage: log.mileage,
          date: log.date,
        });
      }
    }
    if (log.is_full_tank) previousFull = log;
  }

  return points;
}

export function averageConsumption(logs: FuelLog[]) {
  const series = consumptionSeries(logs);
  if (!series.length) return 0;
  return Math.round((series.reduce((sum, p) => sum + p.l100, 0) / series.length) * 10) / 10;
}

export function averagePrice(logs: FuelLog[]) {
  if (!logs.length) return 0;
  return Math.round((logs.reduce((sum, l) => sum + l.price_per_liter, 0) / logs.length) * 1000) / 1000;
}

export function spendInLastDays(logs: FuelLog[], days = 30) {
  const cutoff = Date.now() - days * 86_400_000;
  return logs
    .filter((log) => new Date(log.date).getTime() >= cutoff)
    .reduce((sum, log) => sum + log.total_cost, 0);
}

export function totalFuelCost(logs: FuelLog[]) {
  return logs.reduce((sum, log) => sum + log.total_cost, 0);
}

export function lastFullTank(logs: FuelLog[]) {
  return (
    [...logs]
      .filter((log) => log.is_full_tank)
      .sort((a, b) => b.mileage - a.mileage)[0] ?? null
  );
}

export function estimatedRangeKm(logs: FuelLog[], tankLiters = 50) {
  const consumption = averageConsumption(logs);
  if (!consumption) return 0;
  return Math.round((tankLiters / consumption) * 100);
}

export interface FuelStation {
  id: string;
  name: string;
  brand: string;
  distanceM: number;
  coords: Coords;
}

const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';

/**
 * OSM Overpass lookup for `amenity=fuel` within 80 m of the driver.
 * Silent failure returns an empty list. Detection is a convenience, never a blocker.
 */
export async function findNearbyFuelStation(coords: Coords, radiusM = 80): Promise<FuelStation[]> {
  const query = `[out:json][timeout:12];node(around:${radiusM},${coords.lat},${coords.lng})["amenity"="fuel"];out body 5;`;
  try {
    const response = await fetch(OVERPASS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      elements?: { id: number; lat: number; lon: number; tags?: Record<string, string> }[];
    };
    return (payload.elements ?? []).map((element) => {
      const stationCoords = { lat: element.lat, lng: element.lon };
      return {
        id: String(element.id),
        name: element.tags?.name ?? element.tags?.brand ?? 'Fuel station',
        brand: element.tags?.brand ?? element.tags?.operator ?? 'Independent',
        distanceM: Math.round(metersBetween(coords, stationCoords)),
        coords: stationCoords,
      };
    }).sort((a, b) => a.distanceM - b.distanceM);
  } catch {
    return [];
  }
}
