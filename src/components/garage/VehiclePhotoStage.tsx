import { CarFront, Maximize2, Minus, Plus, Upload } from 'lucide-react';
import { useState, type PointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { usePhotoFraming } from '@/lib/photoFraming';
import { cn } from '@/lib/utils';

/** Four-side elliptical feather: no rectangular edges against #050507. */
const STAGE_MASK = 'radial-gradient(ellipse 66% 64% at 50% 52%, black 40%, transparent 94%)';

interface VehiclePhotoStageProps {
  photoUrl?: string | null;
  alt: string;
  onUpload?: () => void;
  compact?: boolean;
  /** Strips the card chrome so the stage floats on the obsidian canvas. */
  bare?: boolean;
  className?: string;
  /** Enables the shared Studio Match grade and vertical framing for this car. */
  vehicleId?: string;
}

/**
 * Studio presentation for a real owner photo: spotlight wash, wet-floor
 * reflection, vignette and pointer-anchored zoom. No 3D runtime is involved.
 */
export function VehiclePhotoStage({
  photoUrl,
  alt,
  onUpload,
  compact,
  bare,
  className,
  vehicleId,
}: VehiclePhotoStageProps) {
  const [zoom, setZoom] = useState(1);
  const [origin, setOrigin] = useState({ x: 50, y: 52 });
  const [portrait, setPortrait] = useState(false);
  const [framing] = usePhotoFraming(vehicleId);

  const inspect = (event: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setOrigin({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  if (!photoUrl) {
    return (
      <div
        className={cn(
          'relative flex h-full min-h-[190px] flex-col items-center justify-center overflow-hidden px-5 py-8 text-center',
          bare
            ? 'bg-transparent'
            : 'rounded-3xl border border-dashed border-white/10 bg-[radial-gradient(circle_at_50%_15%,rgba(236,238,242,0.05),rgba(5,5,7,0.92)_68%)]',
          className,
        )}
      >
        {!bare ? (
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        ) : null}
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.035]">
          <CarFront className="h-6 w-6 text-slate-500" strokeWidth={1.4} />
        </span>
        <p className="mt-4 font-display text-base font-medium leading-[1.04] tracking-[-0.03em] text-porcelain">
          Your car belongs here.
        </p>
        <p className="mt-1 max-w-[260px] text-[11.5px] leading-relaxed text-slate-500">
          Upload a front three-quarter photo and the obsidian studio will do the rest.
        </p>
        {onUpload ? (
          <Button size="sm" className="mt-4" onClick={onUpload}>
            <Upload className="h-3.5 w-3.5" />
            Upload your car photo
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative h-full min-h-[190px] overflow-hidden',
        bare
          ? 'bg-transparent'
          : 'rounded-3xl border border-white/[0.07] bg-[radial-gradient(circle_at_50%_18%,rgba(56,189,248,0.13),rgba(5,5,7,0.94)_70%)]',
        className,
      )}
      onPointerMove={inspect}
    >
      {!bare ? (
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.06),transparent_45%)]" />

      <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-5">
        <div className="relative h-full w-full">
          {portrait ? (
            <img
              src={photoUrl}
              alt=""
              aria-hidden
              draggable={false}
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
              style={{ objectPosition: `50% ${framing.positionY}%` }}
            />
          ) : null}
          <img
            src={photoUrl}
            alt={alt}
            onLoad={(event) => {
              const image = event.currentTarget;
              setPortrait(image.naturalHeight > image.naturalWidth);
            }}
            className={cn(
              'relative z-10 transition-transform duration-500 ease-out',
              // Bare stage: the element box matches the rendered photo so the
              // four-side mask feathers the actual image edges, not empty box.
              bare || portrait ? 'object-contain' : 'object-cover',
              bare ? 'max-h-full max-w-full' : 'h-full w-full',
            )}
            style={{
              objectPosition: `50% ${framing.positionY}%`,
              filter: framing.studioMatch ? 'brightness(0.88) contrast(1.06)' : undefined,
              transform: `scale(${zoom})`,
              transformOrigin: `${origin.x}% ${origin.y}%`,
              ...(bare ? { maskImage: STAGE_MASK, WebkitMaskImage: STAGE_MASK } : {}),
            }}
            draggable={false}
          />
          {!compact ? (
            <img
              src={photoUrl}
              alt=""
              aria-hidden
              className="absolute inset-x-0 top-[86%] z-0 h-[34%] w-full -scale-y-100 object-contain opacity-25 blur-[1.5px] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.5),transparent_72%)]"
              draggable={false}
            />
          ) : null}
          {bare ? (
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_66%_at_50%_52%,transparent_52%,#050507_96%)]" />
          ) : null}
        </div>
      </div>

      {!bare ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-obsidian/90 via-obsidian/25 to-transparent" />
          <div className="pointer-events-none absolute inset-0 video-vignette" />
        </>
      ) : null}

      {!compact ? (
        <div className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded-full border border-white/10 bg-black/55 p-1 backdrop-blur-xl">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((value) => Math.max(1, Number((value - 0.25).toFixed(2))))}
            className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-slate-300 hover:bg-white/10"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="font-num w-9 text-center text-[11.5px] text-slate-400">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((value) => Math.min(2.5, Number((value + 0.25).toFixed(2))))}
            className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-slate-300 hover:bg-white/10"
          >
            <Plus className="h-3 w-3" />
          </button>
          <button
            type="button"
            aria-label="Reset zoom"
            onClick={() => {
              setZoom(1);
              setOrigin({ x: 50, y: 52 });
            }}
            className="focus-ring flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-white/10"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
