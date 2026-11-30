import { useCallback, useLayoutEffect, useState } from 'react';
import { safeParseJson } from './utils';

export interface PhotoFraming {
  /** Vertical object-position of the car photo, in percent. */
  positionY: number;
  /** Dark-room grading that settles bright outdoor photos into #050507. */
  studioMatch: boolean;
  /** Optional manual size override for the photo, 0.7 to 1.8. */
  scale: number;
  /** Horizontal drag offset, as a fraction of the safe-zone width. */
  offsetX: number;
  /** Vertical drag offset, as a fraction of the safe-zone height. */
  offsetY: number;
}

export const DEFAULT_FRAMING: PhotoFraming = {
  positionY: 50,
  studioMatch: true,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};
export const FRAMING_MIN = 20;
export const FRAMING_MAX = 80;
export const SCALE_MIN = 0.7;
export const SCALE_MAX = 1.8;

const FRAMING_KEY = 'carvia.photo.framing.v1';
export const FRAMING_EVENT = 'carvia:photo-framing';

type FramingMap = Record<string, PhotoFraming>;
type FramingMode = 'demo' | 'live';

/**
 * Demo framing is device-local. Authenticated framing lives in
 * `vehicles.photo_framing`; this module only keeps an in-memory mirror so the
 * reveal stage can read it synchronously without touching localStorage.
 */
let framingMode: FramingMode = 'demo';
const liveFramings: FramingMap = {};

function readMap<T>(key: string): Record<string, T> {
  if (typeof window === 'undefined') return {};
  return safeParseJson<Record<string, T>>(window.localStorage.getItem(key), {});
}

function writeMap<T>(key: string, value: Record<string, T>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota exceeded: the framing simply stays in memory for this session */
  }
}

function emit(vehicleId: string | undefined, framing: PhotoFraming | undefined, source: 'user' | 'cloud' | 'mode') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(FRAMING_EVENT, { detail: { vehicleId, framing, source } }),
  );
}

/** Switches the store before a route's data is hydrated. */
export function setFramingMode(mode: FramingMode) {
  if (framingMode === mode) return;
  framingMode = mode;
  emit(undefined, undefined, 'mode');
}

export function normalizeFraming(value: Partial<PhotoFraming> | null | undefined): PhotoFraming {
  const source = value ?? {};
  const number = (input: unknown, fallback: number) =>
    typeof input === 'number' && Number.isFinite(input) ? input : fallback;
  return {
    positionY: Math.min(FRAMING_MAX, Math.max(FRAMING_MIN, number(source.positionY, 50))),
    studioMatch: source.studioMatch !== false,
    scale: Math.min(SCALE_MAX, Math.max(SCALE_MIN, number(source.scale, 1))),
    offsetX: Math.max(-1, Math.min(1, number(source.offsetX, 0))),
    offsetY: Math.max(-1, Math.min(1, number(source.offsetY, 0))),
  };
}

export function readFraming(vehicleId: string | undefined): PhotoFraming {
  if (!vehicleId) return DEFAULT_FRAMING;
  if (framingMode === 'live') {
    return { ...DEFAULT_FRAMING, ...(liveFramings[vehicleId] ?? {}) };
  }
  return { ...DEFAULT_FRAMING, ...(readMap<PhotoFraming>(FRAMING_KEY)[vehicleId] ?? {}) };
}

export function writeFraming(vehicleId: string, patch: Partial<PhotoFraming>) {
  const current =
    framingMode === 'live' ? liveFramings[vehicleId] : readMap<PhotoFraming>(FRAMING_KEY)[vehicleId];
  const next = normalizeFraming({ ...DEFAULT_FRAMING, ...current, ...patch });

  if (framingMode === 'live') {
    liveFramings[vehicleId] = next;
  } else {
    const map = readMap<PhotoFraming>(FRAMING_KEY);
    map[vehicleId] = next;
    writeMap(FRAMING_KEY, map);
  }
  emit(vehicleId, next, 'user');
}

/**
 * Copies a cloud framing value into the in-memory mirror. Emissions are marked
 * as cloud so the data layer does not write the same value straight back.
 */
export function hydrateFraming(
  vehicleId: string,
  framing: Partial<PhotoFraming> | null | undefined,
) {
  const next = normalizeFraming(framing);
  const current = readFraming(vehicleId);
  if (
    current.positionY === next.positionY &&
    current.studioMatch === next.studioMatch &&
    current.scale === next.scale &&
    current.offsetX === next.offsetX &&
    current.offsetY === next.offsetY
  ) {
    return;
  }

  if (framingMode === 'live') {
    liveFramings[vehicleId] = next;
  } else {
    const map = readMap<PhotoFraming>(FRAMING_KEY);
    map[vehicleId] = next;
    writeMap(FRAMING_KEY, map);
  }
  emit(vehicleId, next, 'cloud');
}

/** Per-vehicle framing shared by the reveal stage, the cockpit hero and settings. */
export function usePhotoFraming(vehicleId: string | undefined) {
  const [framing, setFraming] = useState<PhotoFraming>(() => readFraming(vehicleId));

  useLayoutEffect(() => {
    setFraming(readFraming(vehicleId));
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<{ vehicleId?: string }>).detail;
      if (!vehicleId || !detail?.vehicleId || detail.vehicleId === vehicleId) {
        setFraming(readFraming(vehicleId));
      }
    };
    window.addEventListener(FRAMING_EVENT, sync);
    return () => window.removeEventListener(FRAMING_EVENT, sync);
  }, [vehicleId]);

  const update = useCallback(
    (patch: Partial<PhotoFraming>) => {
      if (!vehicleId) return;
      writeFraming(vehicleId, patch);
      setFraming(readFraming(vehicleId));
    },
    [vehicleId],
  );

  return [framing, update] as const;
}
