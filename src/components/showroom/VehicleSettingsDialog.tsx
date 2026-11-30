import { Camera, Check, Download, ImageOff, Loader2, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { VehiclePhotoPicker, type PhotoSelection } from '@/components/garage/VehiclePhotoPicker';
import { useUpgrade } from '@/components/billing/UpgradeModal';
import { downloadVehicleHistoryCsv } from '@/lib/exportCsv';
import { usePhotoFraming } from '@/lib/photoFraming';
import { ingestVehiclePhoto } from '@/lib/photoIngest';
import { useAuth, useGarage } from '@/lib/store';
import type { Vehicle } from '@/lib/types';
import { cn } from '@/lib/utils';

export function VehicleSettingsDialog({
  open,
  onOpenChange,
  vehicle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: Vehicle;
}) {
  const { mode, setVehiclePhoto, entitlements, fuelFor, maintenanceFor } = useGarage();
  const { openUpgrade } = useUpgrade();
  const { user } = useAuth();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [framing, setFraming] = usePhotoFraming(vehicle.id);

  const exportCsv = () => {
    if (!entitlements.canExportCsv) {
      openUpgrade('csv');
      return;
    }
    const file = downloadVehicleHistoryCsv(vehicle, fuelFor(vehicle.id), maintenanceFor(vehicle.id));
    toast({
      title: 'CSV exported',
      description: `${file} · UTF-8, ready for Excel.`,
      tone: 'success',
    });
  };

  const persistPhoto = async (selection: PhotoSelection | null) => {
    if (!selection) {
      setVehiclePhoto(vehicle.id, '');
      setStatus('Photo removed. The upload silhouette is back on the stage.');
      return;
    }

    setUploading(true);
    setStatus('Normalising and saving your photo…');
    try {
      const file = new File([selection.blob], selection.fileName, {
        type: selection.blob.type || 'image/jpeg',
      });
      const result = await ingestVehiclePhoto({
        file,
        vehicleId: vehicle.id,
        userId: user?.id,
        live: mode === 'live',
      });
      setVehiclePhoto(vehicle.id, result.displayUrl, result.storagePath);
      setStatus(`Photo saved untouched (${result.width}×${result.height}). Size and position it from the garage stage.`);
      toast({
        title: 'Photo updated',
        description: 'Use Adjust size in the garage to frame it.',
        tone: 'success',
      });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The photo could not be saved.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Garage settings"
      description="Your real car photo is the showroom. Upload once, replace any time."
      className="sm:max-w-xl"
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11.5px] text-slate-500">Active car</p>
              <p className="mt-1 text-[13px] text-porcelain">
                {vehicle.make} {vehicle.model}
              </p>
              <p className="mt-0.5 text-[11.5px] text-slate-500">
                {vehicle.year} · {vehicle.engine} · {vehicle.body_style}
              </p>
            </div>
            <span className="text-[11px] text-slate-500">
              {vehicle.photo_url ? 'Photo live' : 'Awaiting photo'}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-slate-500">
            <span className="flex items-center gap-1">
              <Check className="h-3 w-3 text-[#949BA8]" />
              Stable Storage path stored on the vehicle row
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-[#949BA8]" />
              Owner-folder Storage policy
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <VehiclePhotoPicker
            previewUrl={vehicle.photo_url}
            onSelect={(selection) => void persistPhoto(selection)}
            busy={uploading}
            framing={framing}
            onFramingChange={setFraming}
            label="Vehicle photo"
            hint="Front three-quarter or side profile, whole car in frame. We resize it to 2000 px and keep it in your account's folder."
          />
          {uploading ? (
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-slate-500">
              <Loader2 className="h-3 w-3 animate-spin text-[#68707E]" />
              Uploading to vehicle-photos…
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-porcelain">Studio Match</p>
              <p className="mt-0.5 max-w-[280px] text-[11.5px] leading-relaxed text-slate-500">
                Dark-room grading and edge feathering for bright daytime photos. Switch off to see
                your original frame untouched.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/40 p-1">
              {[
                { label: 'Original', value: false },
                { label: 'Studio Match', value: true },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={framing.studioMatch === option.value}
                  onClick={() => setFraming({ studioMatch: option.value })}
                  className={cn(
                    'focus-ring rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors',
                    framing.studioMatch === option.value
                      ? 'bg-porcelain text-obsidian'
                      : 'text-slate-400 hover:text-porcelain',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-[#68707E]" />
            <p className="text-[12px] font-medium text-porcelain">How the studio frames it</p>
          </div>
          <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-slate-500">
            <li>· The untouched photo melts in with a soft multi-edge feather mask.</li>
            <li>· A blurred copy of the same photo bleeds its light into the obsidian floor.</li>
            <li>· Gentle grading and an overhead spotlight tame bright daytime skies.</li>
            <li>· Adjust size in the garage controls scale and position; it is remembered per car.</li>
          </ul>
        </div>

        {vehicle.photo_url ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setVehiclePhoto(vehicle.id, '');
              setStatus('Photo removed.');
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove current photo
          </Button>
        ) : (
          <p className="flex items-center gap-1.5 text-[11.5px] text-slate-500">
            <ImageOff className="h-3.5 w-3.5" />
            No photo yet. The stage shows the upload silhouette.
          </p>
        )}

        {status ? (
          <p className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[11.5px] leading-relaxed text-silver">
            {status}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
            {!entitlements.canExportCsv ? <Lock className="h-3 w-3 text-amber-200" /> : null}
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
