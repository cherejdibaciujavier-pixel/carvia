import { registerSW } from 'virtual:pwa-register';

export function registerServiceWorker() {
  if (typeof window === 'undefined' || import.meta.env.DEV) return;
  try {
    registerSW({ immediate: true });
  } catch (error) {
    console.warn('[Infricar] service worker registration skipped', error);
  }
}
