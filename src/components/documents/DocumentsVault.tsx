import { Download, FileText, Loader2, Lock, ScanLine, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AmbientVideo } from '@/components/effects/AmbientVideo';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useUpgrade } from '@/components/billing/UpgradeModal';
import {
  createCloudDocument,
  deleteCloudDocument,
  formatFileSize,
  getDocumentDownloadUrl,
  loadCloudDocuments,
  loadDocuments,
  persistDocuments,
  uploadCloudDocument,
  type CloudDocument,
} from '@/lib/documents';
import {
  assertAllowedUpload,
  DOCUMENT_ACCEPT,
  DOCUMENT_RULE,
} from '@/lib/fileSafety';
import { useAuth, useGarage } from '@/lib/store';
import type { Vehicle } from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';

export function DocumentsVault({ vehicle }: { vehicle: Vehicle }) {
  const { mode, entitlements, syncRevision } = useGarage();
  const { user } = useAuth();
  const { openUpgrade } = useUpgrade();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const loadedKeyRef = useRef<string | null>(null);
  const [documents, setDocuments] = useState<CloudDocument[]>(() =>
    mode === 'demo' ? loadDocuments(vehicle.id, mode) : [],
  );
  const [loading, setLoading] = useState(mode === 'live');
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const key = `${mode}:${vehicle.id}`;
    if (mode === 'demo') {
      loadedKeyRef.current = key;
      setDocuments(loadDocuments(vehicle.id, mode));
      setLoading(false);
      return;
    }
    if (!user) {
      setDocuments([]);
      setLoading(false);
      return;
    }
    // Background syncs refresh the list without flashing a spinner.
    if (loadedKeyRef.current !== key) setLoading(true);
    void loadCloudDocuments(vehicle.id)
      .then((rows) => {
        if (cancelled) return;
        loadedKeyRef.current = key;
        setDocuments(rows);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast({
          title: 'Vault unavailable',
          description: error instanceof Error ? error.message : 'Could not load cloud files.',
          tone: 'warning',
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [vehicle.id, mode, user?.id, syncRevision, toast]);

  const freeLimit = entitlements.maxCloudFiles;
  const isFree = !entitlements.canUseUnlimitedVault;
  const full = isFree && documents.length >= freeLimit;
  const totalBytes = documents.reduce((sum, document) => sum + document.size, 0);
  const renewalDocs = documents.filter(
    (document) => document.kind === 'Insurance' || document.kind === 'Inspection',
  );

  const commit = (next: CloudDocument[]) => {
    setDocuments(next);
    persistDocuments(vehicle.id, next);
  };

  const requestUpload = () => {
    if (full) {
      openUpgrade('vault');
      return;
    }
    fileRef.current?.click();
  };

  const onFile = async (file: File) => {
    if (full) {
      openUpgrade('vault');
      return;
    }
    try {
      assertAllowedUpload(file, DOCUMENT_RULE);
    } catch (error) {
      toast({
        title: 'File not added',
        description: error instanceof Error ? error.message : 'That file cannot be added.',
        tone: 'warning',
      });
      return;
    }

    if (mode === 'demo') {
      const document = createCloudDocument(vehicle.id, file);
      commit([document, ...documents]);
      toast({
        title: 'Added to the Cloud Vault',
        description: isFree
          ? `${documents.length + 1} of ${freeLimit} free cloud files used.`
          : 'Unlimited Pro vault. The original stays attached to this car.',
        tone: 'success',
      });
      return;
    }

    if (!user) {
      toast({
        title: 'Sign in to upload',
        description: 'Cloud files need an authenticated account.',
        tone: 'warning',
      });
      return;
    }

    setUploading(true);
    try {
      const document = await uploadCloudDocument({
        file,
        vehicleId: vehicle.id,
        userId: user.id,
      });
      setDocuments((current) => [
        document,
        ...current.filter((entry) => entry.id !== document.id),
      ]);
      toast({
        title: 'Added to the Cloud Vault',
        description: isFree
          ? `${documents.length + 1} of ${freeLimit} free cloud files used.`
          : 'Unlimited Pro vault. The original is stored privately in your account.',
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: error instanceof Error ? error.message : 'That file could not be uploaded.',
        tone: 'warning',
      });
    } finally {
      setUploading(false);
    }
  };

  const remove = async (document: CloudDocument) => {
    if (mode === 'demo') {
      commit(documents.filter((entry) => entry.id !== document.id));
      return;
    }
    setBusyId(document.id);
    try {
      await deleteCloudDocument(document);
      setDocuments((current) => current.filter((entry) => entry.id !== document.id));
      toast({
        title: 'File removed',
        description: 'The private attachment and its record were deleted.',
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'Could not remove file',
        description: error instanceof Error ? error.message : 'Try again in a moment.',
        tone: 'warning',
      });
    } finally {
      setBusyId(null);
    }
  };

  const download = async (document: CloudDocument) => {
    if (mode === 'demo') {
      toast({
        title: 'Demo metadata only',
        description: 'The demo lists vault slots without storing file bodies.',
        tone: 'info',
      });
      return;
    }
    setBusyId(document.id);
    // Open the tab inside the click gesture, then point it at the short-lived
    // signed URL once the request resolves so popup blockers stay quiet.
    const tab = window.open('about:blank', '_blank');
    try {
      const url = await getDocumentDownloadUrl(document);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch (error) {
      tab?.close();
      toast({
        title: 'Could not open file',
        description: error instanceof Error ? error.message : 'Try again in a moment.',
        tone: 'warning',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]">
      <div className="relative min-h-[170px] overflow-hidden">
        <AmbientVideo
          src="/media/higgsfield/vault-glass.mp4"
          poster="/media/higgsfield/vault-glass-poster.jpg"
          opacity={0.38}
          scrim="left"
        />
        <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-end md:justify-between md:p-8">
          <div className="max-w-xl">
            <p className="text-[12px] text-[#949BA8]">Document vault</p>
            <h2 className="mt-2 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-3xl">
              Every paper, in one place.
            </h2>
            <p className="mt-2 text-[12px] text-[#949BA8]">
              {isFree ? `${documents.length} of ${freeLimit} free cloud files` : 'Unlimited cloud storage'}
              {' · '}
              {totalBytes ? formatFileSize(totalBytes) : 'No files yet'}
            </p>
            <p className="mt-1 text-[11.5px] text-[#68707E]">
              Upcoming expirations:{' '}
              {renewalDocs.length
                ? `${renewalDocs.length} renewal document${renewalDocs.length === 1 ? '' : 's'} on file`
                : 'no renewal dates added yet'}
            </p>
          </div>
          <Button
            size="sm"
            variant={full ? 'premium' : 'secondary'}
            onClick={requestUpload}
            disabled={uploading || loading}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : full ? (
              <Lock className="h-3.5 w-3.5" />
            ) : (
              <ScanLine className="h-3.5 w-3.5" />
            )}
            {uploading ? 'Scanning...' : full ? 'Unlock unlimited' : 'Scan document'}
          </Button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept={DOCUMENT_ACCEPT}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onFile(file);
          event.target.value = '';
        }}
      />

      <div className="border-t border-white/[0.06] px-6 md:px-8">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-[12px] text-[#68707E]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading encrypted vault files...
          </div>
        ) : documents.length ? (
          <div className="divide-y divide-white/[0.06]">
            {documents
              .slice()
              .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at))
              .map((document) => (
                <div key={document.id} className="flex items-center gap-3 py-4">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#68707E]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] text-porcelain">{document.name}</p>
                    <p className="font-num text-[11.5px] text-[#68707E]">
                      {document.kind} · {formatFileSize(document.size)} ·{' '}
                      {formatDate(document.uploaded_at)}
                    </p>
                  </div>
                  <span className="hidden text-[10.5px] text-[#68707E] sm:inline">
                    {document.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Image'}
                  </span>
                  <button
                    type="button"
                    aria-label={`Download ${document.name}`}
                    onClick={() => void download(document)}
                    disabled={busyId === document.id}
                    className="focus-ring rounded-full p-1.5 text-[#68707E] transition-colors hover:bg-white/[0.05] hover:text-[#ECEEF2] disabled:opacity-40"
                  >
                    {busyId === document.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${document.name}`}
                    onClick={() => void remove(document)}
                    disabled={busyId === document.id}
                    className="focus-ring rounded-full p-1.5 text-[#68707E] transition-colors hover:bg-telemetry-crimson/10 hover:text-telemetry-crimson disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
          </div>
        ) : (
          <div className="py-10 text-center">
            <FileText className="mx-auto h-5 w-5 text-[#68707E]" />
            <p className="mt-2 text-[12px] text-[#68707E]">
              No cloud files yet. Text-only OCR and logs never use a vault slot.
            </p>
          </div>
        )}

        <div className="flex items-start gap-2.5 border-t border-white/[0.06] py-4">
          <ScanLine className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#68707E]" />
          <p className="text-[11.5px] leading-[1.65] text-[#949BA8]">
            OCR text scanning, fuel logs and service notes stay{' '}
            <span className="text-porcelain">unlimited and free</span>. Only the original cloud
            attachment counts toward the Free 3-file vault.
          </p>
        </div>
      </div>
    </section>
  );
}
