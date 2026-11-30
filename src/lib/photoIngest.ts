import { saveDemoPhoto } from './demoPhotoStore';
import { assertAllowedUpload, VEHICLE_PHOTO_RULE } from './fileSafety';
import { supabase } from './supabase';
import { uploadVehicleAsset } from './vehiclePhoto';

/** Fast, lossless-enough normalisation: no AI, no worker, no long wait. */
const MAX_EDGE = 2000;
const JPEG_QUALITY = 0.86;

export interface IngestOptions {
  file: File;
  vehicleId: string;
  userId?: string | null;
  /** Signed-in garages upload to the vehicle-photos bucket. */
  live: boolean;
}

export interface IngestResult {
  displayUrl: string;
  storagePath?: string;
  width: number;
  height: number;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This photo could not be opened.'));
    image.src = source;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The photo could not be compressed.'))),
      type,
      quality,
    );
  });
}

/**
 * EXIF orientation is applied by the browser decode, so drawing to a canvas
 * bakes the rotation in and the stored JPEG always displays upright.
 */
export async function normalizeVehiclePhoto(file: File) {
  assertAllowedUpload(file, VEHICLE_PHOTO_RULE);
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot prepare the photo.');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);
    const blob = await canvasBlob(canvas, 'image/jpeg', JPEG_QUALITY);
    return { blob, dataUrl: canvas.toDataURL('image/jpeg', JPEG_QUALITY), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * One upload path for every surface: normalise → demo IndexedDB or
 * vehicle-photos bucket → the URL the vehicle (and the reveal) should show.
 */
export async function ingestVehiclePhoto({
  file,
  vehicleId,
  userId,
  live,
}: IngestOptions): Promise<IngestResult> {
  const { blob, dataUrl, width, height } = await normalizeVehiclePhoto(file);

  if (live && supabase && userId) {
    const uploaded = await uploadVehicleAsset(
      userId,
      vehicleId,
      blob,
      'photo.jpg',
      'image/jpeg',
    );
    if (uploaded.error || !uploaded.url) {
      throw new Error(uploaded.error ?? 'The photo could not be uploaded.');
    }
    const { error } = await supabase
      .from('vehicles')
      .update({ photo_url: uploaded.url, photo_path: uploaded.path ?? null })
      .eq('id', vehicleId);
    if (error) throw new Error(error.message);
    return { displayUrl: uploaded.url, storagePath: uploaded.path, width, height };
  }

  await saveDemoPhoto(vehicleId, dataUrl);
  return { displayUrl: dataUrl, width, height };
}
