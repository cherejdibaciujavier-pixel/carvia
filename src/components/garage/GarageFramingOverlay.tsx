import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCcw, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DEFAULT_FRAMING,
  SCALE_MAX,
  SCALE_MIN,
  type PhotoFraming,
} from '@/lib/photoFraming';
import { cn } from '@/lib/utils';

interface Props {
  photoUrl: string;
  vehicleLabel: string;
  initial: PhotoFraming;
  onCancel: () => void;
  onSave: (next: PhotoFraming) => void;
}

const MASK =
  'radial-gradient(ellipse 96% 92% at 50% 48%, #000 48%, rgba(0,0,0,0.86) 72%, rgba(0,0,0,0.3) 90%, transparent 100%)';
const OFFSET_LIMIT = 0.35;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * In-context framing: the untouched photo, composited exactly as the garage
 * stage will show it, with scale + drag controls floating over the real floor.
 */
export function GarageFramingOverlay({ photoUrl, vehicleLabel, initial, onCancel, onSave }: Props) {
  const [scale, setScale] = useState(initial.scale ?? 1);
  const [offsetX, setOffsetX] = useState(initial.offsetX ?? 0);
  const [offsetY, setOffsetY] = useState(initial.offsetY ?? 0);
  const stageRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ distance: number; scale: number } | null>(null);
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);

  const setClampedScale = useCallback((value: number) => {
    setScale(round(clamp(value, SCALE_MIN, SCALE_MAX)));
  }, []);

  useEffect(() => {
    restoreRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = window.setTimeout(() => {
      overlayRef.current?.querySelector<HTMLElement>('input[type="range"]')?.focus();
    }, 60);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
        return;
      }
      if (event.key !== 'Tab' || !overlayRef.current) return;
      const focusable = Array.from(
        overlayRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      restoreRef.current?.focus({ preventScroll: true });
    };
  }, [onCancel]);

  const reset = () => {
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  /* ---------------------------------------------------------------- gestures */
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* synthetic pointers have no capture target */
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      drag.current = { x: event.clientX, y: event.clientY, offsetX, offsetY };
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale };
      drag.current = null;
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size >= 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      setClampedScale(gesture.current.scale * (distance / gesture.current.distance));
      return;
    }

    const active = drag.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!active || !rect) return;
    setOffsetX(
      round(clamp(active.offsetX + (event.clientX - active.x) / Math.max(rect.width, 1), -OFFSET_LIMIT, OFFSET_LIMIT)),
    );
    setOffsetY(
      round(clamp(active.offsetY + (event.clientY - active.y) / Math.max(rect.height, 1), -OFFSET_LIMIT, OFFSET_LIMIT)),
    );
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) gesture.current = null;
    if (pointers.current.size === 0) drag.current = null;
  };

  const onWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    setClampedScale(scale * Math.exp(-event.deltaY * 0.0015));
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Frame ${vehicleLabel}`}
      className="absolute inset-0 z-50"
    >
      <div className="absolute inset-0 bg-[#050507]/62 backdrop-blur-[2px]" />

      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onWheel={onWheel}
        className="absolute inset-0 touch-none overflow-hidden"
        style={{ cursor: drag.current ? 'grabbing' : 'grab' }}
      >
        <img
          src={photoUrl}
          alt=""
          aria-hidden
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl"
        />
        <div
          className="absolute inset-0"
          style={{ filter: 'brightness(0.90) contrast(1.06) saturate(0.96)' }}
        >
          <img
            src={photoUrl}
            alt={`${vehicleLabel} framing preview`}
            draggable={false}
            className="h-full w-full object-cover"
            style={{
              filter: 'brightness(1) saturate(1.02)',
              transform: `translate(${offsetX * 100}%, ${offsetY * 100}%) scale(${scale})`,
              maskImage: MASK,
              WebkitMaskImage: MASK,
            }}
          />
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[16%] bg-gradient-to-b from-[#050507] to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-[#050507] via-[#050507]/70 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[14%] bg-gradient-to-r from-[#050507] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[14%] bg-gradient-to-l from-[#050507] to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_6%,rgba(255,228,196,0.14),rgba(56,189,248,0.05)_32%,transparent_60%)]" />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[calc(1rem+env(safe-area-inset-top))] z-10 flex justify-center px-4">
        <span className="rounded-full border border-white/10 bg-black/45 px-3 py-1 font-num text-[11.5px] uppercase tracking-[0.10em] text-zinc-400 backdrop-blur-xl">
          Studio framing · {vehicleLabel}
        </span>
      </div>

      <div className="absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 sm:inset-x-auto sm:left-1/2 sm:w-[min(560px,calc(100%-32px))] sm:-translate-x-1/2">
        <div className="rounded-[22px] border border-white/10 bg-[#0b0c10]/85 p-3 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Smaller"
              onClick={() => setClampedScale(scale - 0.05)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/[0.1]"
            >
              −
            </button>
            <input
              aria-label="Car scale"
              type="range"
              min={Math.round(SCALE_MIN * 100)}
              max={Math.round(SCALE_MAX * 100)}
              step={1}
              value={Math.round(scale * 100)}
              onChange={(event) => setClampedScale(Number(event.target.value) / 100)}
              className="h-1 w-full flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-sky-400 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_0_0_4px_rgba(255,255,255,0.12)]"
            />
            <button
              type="button"
              aria-label="Bigger"
              onClick={() => setClampedScale(scale + 0.05)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/[0.1]"
            >
              +
            </button>
            <span className="w-14 shrink-0 text-right font-num text-[12px] tabular-nums tracking-tight text-porcelain">
              {Math.round(scale * 100)}%
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={reset}
              className="h-8 gap-1.5 px-2.5 text-[11.5px] text-zinc-400 hover:text-porcelain"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onCancel}
              className="h-8 gap-1.5 px-2.5 text-[11.5px] text-zinc-400 hover:text-porcelain"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </Button>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-1.5 text-[11.5px] uppercase tracking-[0.10em] text-zinc-500 sm:flex">
                <Maximize2 className="h-3 w-3" />
                Drag to centre
              </span>
              <Button
                size="sm"
                onClick={() => onSave({ ...DEFAULT_FRAMING, ...initial, scale, offsetX, offsetY })}
                className={cn('h-8 px-4 text-[11.5px] font-medium')}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
