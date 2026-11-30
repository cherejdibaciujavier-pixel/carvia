import { assertAllowedUpload, MAX_VEHICLE_PHOTO_BYTES, VEHICLE_PHOTO_RULE } from './fileSafety';
import { supabase } from './supabase';

export { MAX_VEHICLE_PHOTO_BYTES };
const MAX_EDGE = 1800;
const JPEG_QUALITY = 0.86;

export type PreparedVehiclePhoto = {
  blob: Blob;
  previewUrl: string;
  /** Session/local fallback that survives a reload without Supabase Storage. */
  dataUrl: string;
  fileName: string;
};

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The image could not be decoded.'));
    image.src = source;
  });
}

/**
 * Downsizes a phone photo before it enters Storage or the local cache. A 12 MB
 * camera file becomes a ~250 to 500 KB JPEG that still looks sharp on the stage.
 */
export async function prepareVehiclePhoto(file: File): Promise<PreparedVehiclePhoto> {
  assertAllowedUpload(file, VEHICLE_PHOTO_RULE);

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot prepare the photo.');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
    );
    if (!blob) throw new Error('The photo could not be compressed.');

    return {
      blob,
      previewUrl: URL.createObjectURL(blob),
      dataUrl: canvas.toDataURL('image/jpeg', JPEG_QUALITY),
      fileName: file.name.replace(/\.[^.]+$/, '') + '.jpg',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Public bucket path: `<user_id>/<vehicle_id>/photo-<timestamp>.jpg`.
 * Storage policies only allow the owner's folder, so one account can never
 * overwrite another account's garage photography.
 */
/**
 * Uploads one normalised JPEG into the owner's folder.
 */
export async function uploadVehicleAsset(
  userId: string,
  vehicleId: string,
  blob: Blob,
  suffix: string,
  contentType: string,
): Promise<{ url?: string; path?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase Storage is not configured in this build.' };
  const path = `${userId}/${vehicleId}/${Date.now()}-${suffix}`;
  const { error } = await supabase.storage.from('vehicle-photos').upload(path, blob, {
    contentType,
    upsert: true,
    cacheControl: '31536000',
  });
  if (error) return { error: error.message };
  const { data } = supabase.storage.from('vehicle-photos').getPublicUrl(path);
  return data.publicUrl ? { url: data.publicUrl, path } : { error: 'No public URL was returned.' };
}

export async function uploadVehiclePhoto(
  userId: string,
  vehicleId: string,
  blob: Blob,
): Promise<{ url?: string; path?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase Storage is not configured in this build.' };
  const path = `${userId}/${vehicleId}/photo-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from('vehicle-photos').upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: true,
    cacheControl: '31536000',
  });
  if (error) return { error: error.message };
  const { data } = supabase.storage.from('vehicle-photos').getPublicUrl(path);
  return data.publicUrl ? { url: data.publicUrl, path } : { error: 'No public URL was returned.' };
}

/**
 * Storage paths are canonical. URLs are derived for display, so a signed URL
 * with a token is never written to a database row or a local cache.
 */
export function storagePathFromUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith('data:') || value.startsWith('blob:')) return null;
  const markers = [
    '/storage/v1/object/public/vehicle-photos/',
    '/storage/v1/object/sign/vehicle-photos/',
  ];
  for (const marker of markers) {
    const index = value.indexOf(marker);
    if (index >= 0) {
      const rest = value.slice(index + marker.length).split('?')[0];
      try {
        return decodeURIComponent(rest);
      } catch {
        return rest;
      }
    }
  }
  return value.includes('://') ? null : value;
}

/**
 * The vehicle-photos bucket is public, so the permanent public URL is the
 * freshest possible resolution on every device. Vault files are private and
 * use short-lived signed URLs instead.
 */
export function resolveVehiclePhotoUrl(value: string | null | undefined): string {
  if (!value) return '';
  if (value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (!supabase) return value;
  const path = storagePathFromUrl(value);
  if (!path) return value;
  const { data } = supabase.storage.from('vehicle-photos').getPublicUrl(path);
  return data.publicUrl || value;
}

/** Removes a vehicle's photo and vault folders before the row is deleted. */
export async function removeVehicleStorage(userId: string, vehicleId: string) {
  if (!supabase) return;
  const folder = `${userId}/${vehicleId}`;
  for (const bucket of ['vehicle-photos', 'documents'] as const) {
    const { data } = await supabase.storage.from(bucket).list(folder, { limit: 200 });
    if (!data?.length) continue;
    await supabase.storage
      .from(bucket)
      .remove(data.map((file) => `${folder}/${file.name}`));
  }
}

/**
 * Optional AI studio-enhancement seam. Deploy `enhance-vehicle-photo` and point
 * it at a background-removal provider; the UI degrades to the original photo
 * whenever the function is absent.
 */
export async function enhanceVehiclePhoto(
  blob: Blob,
): Promise<{ blob?: Blob; message: string }> {
  if (!supabase) {
    return { message: 'Connect Supabase to enable AI studio enhancement.' };
  }
  try {
    const form = new FormData();
    form.append('photo', blob, 'vehicle.jpg');
    const { data, error } = await supabase.functions.invoke<{
      imageUrl?: string;
      message?: string;
    }>('enhance-vehicle-photo', { body: form });
    if (error) {
      return { message: `Studio enhancement is not available yet (${error.message}).` };
    }
    if (!data?.imageUrl) {
      return { message: data?.message ?? 'The enhancer did not return an image.' };
    }
    const response = await fetch(data.imageUrl);
    if (!response.ok) return { message: 'The enhanced image could not be downloaded.' };
    return { blob: await response.blob(), message: 'Studio enhancement applied.' };
  } catch (error) {
    return {
      message:
        error instanceof Error
          ? `Studio enhancement failed: ${error.message}`
          : 'Studio enhancement failed.',
    };
  }
}
