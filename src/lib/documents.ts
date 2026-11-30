import { supabase } from './supabase';
import { assertAllowedUpload, DOCUMENT_RULE } from './fileSafety';
import { isoDate, safeParseJson, slugify, uid, uuid } from './utils';

export type CloudDocumentKind =
  | 'Insurance'
  | 'Inspection'
  | 'Registration'
  | 'Invoice'
  | 'Document';

export interface CloudDocument {
  id: string;
  vehicle_id: string;
  name: string;
  kind: CloudDocumentKind;
  /** Bytes; metadata only, the demo never persists the file body. */
  size: number;
  uploaded_at: string;
  /** Stable private Storage object path. Null only for demo metadata. */
  storage_path?: string | null;
  user_id?: string;
}

const STORE_KEY = 'carvia.cloud-documents.v1';
const DOCUMENT_BUCKET = 'documents';

type DocumentStore = Record<string, CloudDocument[]>;

function readStore(): DocumentStore {
  if (typeof window === 'undefined') return {};
  return safeParseJson<DocumentStore>(window.localStorage.getItem(STORE_KEY), {});
}

function writeStore(store: DocumentStore) {
  window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

const daysAgo = (days: number) => isoDate(new Date(Date.now() - days * 86_400_000));

function demoDocuments(vehicleId: string): CloudDocument[] {
  if (vehicleId !== 'veh-demo-audi-a3' && vehicleId !== 'veh-demo-seat-leon') return [];
  const prefix = vehicleId === 'veh-demo-audi-a3' ? 'audi' : 'leon';
  return [
    {
      id: `doc-${prefix}-insurance`,
      vehicle_id: vehicleId,
      name: 'insurance-policy-2026.pdf',
      kind: 'Insurance',
      size: 428_400,
      uploaded_at: daysAgo(74),
    },
    {
      id: `doc-${prefix}-itp`,
      vehicle_id: vehicleId,
      name: 'itp-inspection-2026.pdf',
      kind: 'Inspection',
      size: 186_200,
      uploaded_at: daysAgo(41),
    },
    {
      id: `doc-${prefix}-registration`,
      vehicle_id: vehicleId,
      name: 'registration-permit.pdf',
      kind: 'Registration',
      size: 241_800,
      uploaded_at: daysAgo(12),
    },
  ];
}

/** Demo cars start with three vault files so the 4th-file limit is testable. */
export function loadDocuments(vehicleId: string, mode: 'demo' | 'live'): CloudDocument[] {
  if (mode === 'live') return [];
  const store = readStore();
  if (Object.prototype.hasOwnProperty.call(store, vehicleId)) return store[vehicleId];
  return demoDocuments(vehicleId);
}

export function persistDocuments(vehicleId: string, documents: CloudDocument[]) {
  const store = readStore();
  store[vehicleId] = documents;
  writeStore(store);
}

export function createCloudDocument(vehicleId: string, file: File): CloudDocument {
  return {
    id: uid('doc'),
    vehicle_id: vehicleId,
    name: file.name,
    kind: inferDocumentKind(file.name),
    size: file.size,
    uploaded_at: new Date().toISOString(),
  };
}

/**
 * Authenticated vaults are backed by a private bucket plus one row per file.
 * The row stores the permanent object path, never a signed URL, so every
 * device can mint a fresh download link on demand.
 */
export async function loadCloudDocuments(vehicleId: string): Promise<CloudDocument[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('vehicle_documents')
    .select('id, vehicle_id, user_id, name, kind, size, uploaded_at, storage_path')
    .eq('vehicle_id', vehicleId)
    .order('uploaded_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id as string,
    vehicle_id: row.vehicle_id as string,
    user_id: row.user_id as string,
    name: row.name as string,
    kind: row.kind as CloudDocumentKind,
    size: Number(row.size ?? 0),
    uploaded_at: row.uploaded_at as string,
    storage_path: row.storage_path as string,
  }));
}

export async function uploadCloudDocument(input: {
  file: File;
  vehicleId: string;
  userId: string;
}): Promise<CloudDocument> {
  if (!supabase) throw new Error('Cloud sync is not configured in this build.');
  const { file, vehicleId, userId } = input;
  assertAllowedUpload(file, DOCUMENT_RULE);

  const extension: Record<string, string> = {
    'application/pdf': '.pdf',
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const id = uuid();
  const base = slugify(file.name.replace(/\.[^.]+$/, '')).slice(0, 60) || 'document';
  const path = `${userId}/${vehicleId}/${id}-${base}${extension[file.type] ?? ''}`;

  const { error: uploadError } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false, cacheControl: '3600' });
  if (uploadError) throw new Error(uploadError.message);

  const uploadedAt = new Date().toISOString();
  const { error: rowError } = await supabase.from('vehicle_documents').insert({
    id,
    vehicle_id: vehicleId,
    user_id: userId,
    name: file.name,
    kind: inferDocumentKind(file.name),
    size: file.size,
    storage_path: path,
    uploaded_at: uploadedAt,
  });
  if (rowError) {
    await supabase.storage.from(DOCUMENT_BUCKET).remove([path]);
    throw new Error(rowError.message);
  }

  return {
    id,
    vehicle_id: vehicleId,
    user_id: userId,
    name: file.name,
    kind: inferDocumentKind(file.name),
    size: file.size,
    uploaded_at: uploadedAt,
    storage_path: path,
  };
}

export async function deleteCloudDocument(document: CloudDocument): Promise<void> {
  if (!supabase) throw new Error('Cloud sync is not configured in this build.');
  if (document.storage_path) {
    const { error: storageError } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .remove([document.storage_path]);
    if (storageError) throw new Error(storageError.message);
  }
  const { error } = await supabase.from('vehicle_documents').delete().eq('id', document.id);
  if (error) throw new Error(error.message);
}

export async function getDocumentDownloadUrl(document: CloudDocument): Promise<string> {
  if (!supabase || !document.storage_path) {
    throw new Error('This file has no cloud attachment.');
  }
  const { data, error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .createSignedUrl(document.storage_path, 300);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Could not create a download link.');
  }
  return data.signedUrl;
}

export function inferDocumentKind(name: string): CloudDocumentKind {
  const value = name.toLowerCase();
  if (/insur|poliza|police/.test(value)) return 'Insurance';
  if (/itp|itv|inspect|mot/.test(value)) return 'Inspection';
  if (/regist|permiso|circul|title/.test(value)) return 'Registration';
  if (/invoice|factura|receipt|recibo|warranty|garant/.test(value)) return 'Invoice';
  return 'Document';
}

export function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'N/A';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
