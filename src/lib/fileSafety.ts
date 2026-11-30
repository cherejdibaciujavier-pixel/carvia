/**
 * One place for every upload rule. HTML `accept` attributes are a convenience
 * only, so each file input must call `assertAllowedUpload` before reading bytes.
 */

export const MAX_VEHICLE_PHOTO_BYTES = 12 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const VEHICLE_PHOTO_ACCEPT = IMAGE_MIME_TYPES.join(',');
export const DOCUMENT_ACCEPT = DOCUMENT_MIME_TYPES.join(',');

const LABELS: Record<string, string> = {
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'application/pdf': 'PDF',
};

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface UploadRule {
  allowed: readonly string[];
  maxBytes: number;
  label: string;
}

export const VEHICLE_PHOTO_RULE: UploadRule = {
  allowed: IMAGE_MIME_TYPES,
  maxBytes: MAX_VEHICLE_PHOTO_BYTES,
  label: 'photo',
};

export const DOCUMENT_RULE: UploadRule = {
  allowed: DOCUMENT_MIME_TYPES,
  maxBytes: MAX_DOCUMENT_BYTES,
  label: 'document',
};

/**
 * Throws a calm, human error before any FileReader, canvas or network call.
 * The browser-provided MIME type is checked against a strict allowlist, and
 * the byte ceiling is enforced client side to match the Storage bucket limits.
 */
export function assertAllowedUpload(file: File | null | undefined, rule: UploadRule) {
  if (!file) throw new Error(`Choose a ${rule.label} to upload.`);
  if (!file.size) throw new Error(`That ${rule.label} is empty. Choose another file.`);
  if (!rule.allowed.includes(file.type)) {
    const formats = rule.allowed.map((type) => LABELS[type] ?? type).join(', ');
    throw new Error(`Unsupported ${rule.label} format. Use ${formats}.`);
  }
  if (file.size > rule.maxBytes) {
    throw new Error(`The ${rule.label} must be ${formatBytes(rule.maxBytes)} or smaller.`);
  }
}
