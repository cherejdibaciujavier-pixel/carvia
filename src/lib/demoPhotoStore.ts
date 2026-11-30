import { useEffect, useState } from 'react';

/**
 * Demo garages keep the uploaded photo on this device only, in IndexedDB so a
 * 2 000 px JPEG never hits the 5 MB localStorage ceiling.
 */
const DB_NAME = 'carvia-photos';
const STORE = 'photos';
const VERSION = 2;

export const DEMO_PHOTO_EVENT = 'carvia:demo-photo';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

export async function saveDemoPhoto(vehicleId: string, dataUrl: string) {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(dataUrl, vehicleId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
  db.close();
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DEMO_PHOTO_EVENT));
}

export async function clearDemoPhoto(vehicleId: string) {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(vehicleId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
  db.close();
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DEMO_PHOTO_EVENT));
}

export async function clearAllDemoPhotos() {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
  db.close();
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(DEMO_PHOTO_EVENT));
}

export async function loadDemoPhoto(vehicleId: string): Promise<string | undefined> {
  const db = await openDb();
  if (!db) return undefined;
  const result = await new Promise<string | undefined>((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).get(vehicleId);
    request.onsuccess = () => resolve((request.result as string | undefined) ?? undefined);
    request.onerror = () => resolve(undefined);
  });
  db.close();
  return result;
}

export async function loadAllDemoPhotos(): Promise<Record<string, string>> {
  const db = await openDb();
  if (!db) return {};
  const result = await new Promise<Record<string, string>>((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const keys = store.getAllKeys();
    const values = store.getAll();
    tx.oncomplete = () => {
      const map: Record<string, string> = {};
      keys.result.forEach((key, index) => {
        const value = values.result[index];
        if (typeof value === 'string') map[String(key)] = value;
      });
      resolve(map);
    };
    tx.onerror = () => resolve({});
  });
  db.close();
  return result;
}

/** Landing/demo stages pick up a freshly uploaded photo without a reload. */
export function useVehiclePhoto(vehicleId: string, fallback: string) {
  const [url, setUrl] = useState(fallback);

  useEffect(() => {
    let cancelled = false;
    const sync = () => {
      void loadDemoPhoto(vehicleId).then((saved) => {
        if (!cancelled) setUrl(saved ?? fallback);
      });
    };
    sync();
    window.addEventListener(DEMO_PHOTO_EVENT, sync);
    return () => {
      cancelled = true;
      window.removeEventListener(DEMO_PHOTO_EVENT, sync);
    };
  }, [vehicleId, fallback]);

  return url;
}
