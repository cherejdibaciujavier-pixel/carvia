import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

export const AMBIENT_VIDEOS_KEY = 'carvia.ambient-videos.v1';
const AMBIENT_VIDEOS_EVENT = 'carvia:ambient-videos';

function getSnapshot() {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(AMBIENT_VIDEOS_KEY) !== '0';
}

function subscribe(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === AMBIENT_VIDEOS_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(AMBIENT_VIDEOS_EVENT, listener);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(AMBIENT_VIDEOS_EVENT, listener);
  };
}

function readReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Ambient clips are on by default and stay off when the OS asks for less motion. */
export function useAmbientVideos() {
  const enabled = useSyncExternalStore(subscribe, getSnapshot, () => true);
  const [reducedMotion, setReducedMotion] = useState(readReducedMotion);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    window.localStorage.setItem(AMBIENT_VIDEOS_KEY, next ? '1' : '0');
    window.dispatchEvent(new Event(AMBIENT_VIDEOS_EVENT));
  }, []);

  return {
    enabled,
    reducedMotion,
    playVideos: enabled && !reducedMotion,
    setEnabled,
  };
}
