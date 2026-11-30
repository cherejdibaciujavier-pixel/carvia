import { Camera, ImagePlus, Loader2, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import {
  FRAMING_MAX,
  FRAMING_MIN,
  SCALE_MAX,
  SCALE_MIN,
  type PhotoFraming,
} from '@/lib/photoFraming';
import { enhanceVehiclePhoto, prepareVehiclePhoto } from '@/lib/vehiclePhoto';
import { cn } from '@/lib/utils';

export interface PhotoSelection {
  blob: Blob;
  previewUrl: string;
  dataUrl: string;
  fileName: string;
}

interface VehiclePhotoPickerProps {
  previewUrl?: string | null;
  onSelect: (selection: PhotoSelection | null) => void;
  onEnhance?: (blob: Blob) => Promise<Blob | undefined>;
  busy?: boolean;
  compact?: boolean;
  className?: string;
  label?: string;
  hint?: string;
  /** Live vertical framing; the slider only renders when a handler is supplied. */
  framing?: PhotoFraming;
  onFramingChange?: (patch: Partial<PhotoFraming>) => void;
}

/**
 * The single upload surface used by onboarding and vehicle settings. It owns
 * image selection, client-side resizing, preview and the optional AI enhance
 * hook, while the parent decides where the photo is persisted.
 */
export function VehiclePhotoPicker({
  previewUrl,
  onSelect,
  onEnhance,
  busy,
  compact,
  className,
  label = 'Your car photo',
  hint = 'Front three-quarter or clean side profile. JPEG, PNG or WebP up to 12 MB.',
  framing,
  onFramingChange,
}: VehiclePhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const choose = async (file: File | undefined) => {
    if (!file) return;
    try {
      const prepared = await prepareVehiclePhoto(file);
      onSelect(prepared);
      toast({ title: 'Photo ready', description: 'Frame it in the garage reveal.', tone: 'success' });
    } catch (error) {
      toast({
        title: 'Photo not accepted',
        description: error instanceof Error ? error.message : 'Choose another photo.',
        tone: 'warning',
      });
    }
  };

  const applyEnhanced = async (blob: Blob) => {
    const prepared = await prepareVehiclePhoto(
      new File([blob], 'vehicle-enhanced.jpg', { type: blob.type || 'image/jpeg' }),
    );
    onSelect(prepared);
    toast({
      title: 'Studio enhancement applied',
      description: 'The enhanced frame is now staged in the garage.',
      tone: 'success',
    });
  };

  const enhance = async () => {
    if (!previewUrl) return;
    try {
      const response = await fetch(previewUrl);
      const blob = await response.blob();
      if (onEnhance) {
        const enhanced = await onEnhance(blob);
        if (enhanced) {
          await applyEnhanced(enhanced);
          return;
        }
      }
      const result = await enhanceVehiclePhoto(blob);
      if (result.blob) {
        await applyEnhanced(result.blob);
        return;
      }
      toast({
        title: 'Studio enhance',
        description: result.message,
        tone: 'info',
      });
    } catch (error) {
      toast({
        title: 'Studio enhance',
        description: error instanceof Error ? error.message : 'The photo could not be enhanced.',
        tone: 'warning',
      });
    }
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11.5px] font-medium text-porcelain">{label}</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">{hint}</p>
        </div>
        {previewUrl ? (
          <span className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11.5px] uppercase tracking-[0.12em] text-[#949BA8]">
            <Camera className="h-2.5 w-2.5" /> Ready
          </span>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = '';
        }}
      />

      {previewUrl ? (
        <div className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-black/40">
          <img
            src={previewUrl}
            alt="Selected vehicle"
            className={cn('w-full object-cover', compact ? 'h-36' : 'h-48 sm:h-56')}
            style={{
              objectPosition: `50% ${framing?.positionY ?? 50}%`,
              filter: framing?.studioMatch ? 'brightness(0.88) contrast(1.06)' : undefined,
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="absolute inset-x-2 bottom-2 flex flex-wrap gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
              <Upload className="h-3 w-3" /> Replace
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void enhance()}>
              <Sparkles className="h-3 w-3 text-[#949BA8]" /> Enhance
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onSelect(null)}>
              <RotateCcw className="h-3 w-3" /> Clear
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="focus-ring group flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/12 bg-black/25 px-4 py-7 text-center transition-colors hover:border-white/20 hover:bg-white/[0.03] disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#949BA8]" />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
              <ImagePlus className="h-5 w-5 text-[#949BA8]" />
            </span>
          )}
          <span className="text-[12px] font-medium text-porcelain">
            {busy ? 'Preparing photo…' : 'Upload your car photo'}
          </span>
          <span className="max-w-xs text-[11.5px] leading-relaxed text-slate-500">
            Your photo stays inside your account's Storage folder and powers the garage reveal.
          </span>
        </button>
      )}

      {previewUrl && framing && onFramingChange ? (
        <div className="rounded-xl border border-white/[0.07] bg-black/25 px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] uppercase tracking-[0.10em] text-slate-500">
              Vertical framing
            </span>
            <span className="font-num text-[11.5px] text-silver">{framing.positionY}%</span>
          </div>
          <input
            type="range"
            min={FRAMING_MIN}
            max={FRAMING_MAX}
            step={1}
            value={framing.positionY}
            aria-label="Vertical framing"
            onChange={(event) => onFramingChange({ positionY: Number(event.target.value) })}
            className="range-cyan mt-2 w-full"
            style={{
              ['--range-progress' as string]: `${
                ((framing.positionY - FRAMING_MIN) / (FRAMING_MAX - FRAMING_MIN)) * 100
              }%`,
            }}
          />
          <p className="mt-1.5 text-[11.5px] text-slate-500">
            Slides the car up or down so it sits cleanly above the dashboard readouts.
          </p>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11.5px] uppercase tracking-[0.10em] text-slate-500">Car size</span>
            <span className="font-num text-[11.5px] text-silver">
              {Math.round(framing.scale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={Math.round(SCALE_MIN * 100)}
            max={Math.round(SCALE_MAX * 100)}
            step={1}
            value={Math.round(framing.scale * 100)}
            aria-label="Car size"
            onChange={(event) => onFramingChange({ scale: Number(event.target.value) / 100 })}
            className="range-cyan mt-2 w-full"
            style={{
              ['--range-progress' as string]: `${
                ((framing.scale * 100 - SCALE_MIN * 100) / ((SCALE_MAX - SCALE_MIN) * 100)) * 100
              }%`,
            }}
          />

          <button
            type="button"
            onClick={() => onFramingChange({ positionY: 50, scale: 1, offsetX: 0, offsetY: 0 })}
            className="focus-ring mt-2.5 text-[11.5px] text-slate-400 underline-offset-4 transition-colors hover:text-porcelain hover:underline"
          >
            Reset framing
          </button>
        </div>
      ) : null}
    </div>
  );
}
