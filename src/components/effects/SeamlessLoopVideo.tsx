import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface SeamlessLoopVideoProps {
  src: string;
  poster?: string;
  /** Wrapper sizing. */
  className?: string;
  /** Extra classes for each <video> layer. */
  videoClassName?: string;
  /** Slightly under 1 keeps the move calm. */
  rate?: number;
  /** Explicit alias for app heroes that want a slower ambient pace. */
  playbackRate?: number;
  /** Seconds before the end where the standby layer starts. */
  lead?: number;
  /** Crossfade length in ms. */
  fadeMs?: number;
  /** Keep below-the-fold instances light until they approach the viewport. */
  preload?: 'none' | 'metadata' | 'auto';
}

const WEBKIT_PLAYSINLINE = { 'webkit-playsinline': 'true' } as Record<string, string>;

function prefersLightLoop() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
}

/**
 * Native `loop` snaps on the cut. This renders two stacked layers of the same
 * file and crossfades into the standby one before the loop point, so the restart
 * is invisible. Touch devices get a single GPU-light layer with an obsidian
 * "breath" at the loop seam instead of a second decoder.
 */
export function SeamlessLoopVideo({
  src,
  poster,
  className,
  videoClassName,
  rate = 0.85,
  playbackRate,
  lead = 1.2,
  fadeMs = 1100,
  preload = 'auto',
}: SeamlessLoopVideoProps) {
  const activeRate = playbackRate ?? rate;
  const [light, setLight] = useState(prefersLightLoop);
  const aRef = useRef<HTMLVideoElement>(null);
  const bRef = useRef<HTMLVideoElement>(null);
  const singleRef = useRef<HTMLVideoElement>(null);
  const [front, setFront] = useState<'a' | 'b'>('a');
  const [veil, setVeil] = useState(0);
  const fadingRef = useRef(false);

  useEffect(() => {
    const update = () => setLight(prefersLightLoop());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const startCrossfade = useCallback(() => {
    const a = aRef.current;
    const b = bRef.current;
    if (!a || !b || fadingRef.current) return;
    const next = front === 'a' ? 'b' : 'a';
    const standby = next === 'a' ? a : b;
    const outgoing = next === 'a' ? b : a;
    fadingRef.current = true;
    try {
      standby.currentTime = 0;
    } catch {
      /* ignore */
    }
    void standby.play().catch(() => {
      /* autoplay blocked: the visible layer keeps playing */
    });
    setFront(next);
    window.setTimeout(() => {
      outgoing.pause();
      try {
        outgoing.currentTime = 0;
      } catch {
        /* ignore */
      }
      fadingRef.current = false;
    }, fadeMs);
  }, [fadeMs, front]);

  /* ------------------------------------------- two-layer crossfade (desktop) */
  useEffect(() => {
    if (light) return;
    const a = aRef.current;
    const b = bRef.current;
    if (!a || !b) return;

    const setRates = () => {
      a.playbackRate = activeRate;
      b.playbackRate = activeRate;
    };
    setRates();
    a.addEventListener('loadedmetadata', setRates);
    b.addEventListener('loadedmetadata', setRates);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          const current = front === 'a' ? a : b;
          void current.play().catch(() => {});
        } else {
          a.pause();
          b.pause();
        }
      },
      { threshold: 0.01, rootMargin: '160px 0px' },
    );
    observer.observe(a);

    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const current = front === 'a' ? a : b;
      if (fadingRef.current || current.paused) return;
      const { duration, currentTime } = current;
      if (!Number.isFinite(duration) || duration <= lead + 0.2) return;
      if (currentTime >= duration - lead) startCrossfade();
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      a.removeEventListener('loadedmetadata', setRates);
      b.removeEventListener('loadedmetadata', setRates);
    };
  }, [light, activeRate, lead, fadeMs, front, startCrossfade]);

  /* ------------------------------- single layer + seam breath (touch/light) */
  useEffect(() => {
    if (!light) return;
    const video = singleRef.current;
    if (!video) return;

    video.playbackRate = activeRate;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.01, rootMargin: '160px 0px' },
    );
    observer.observe(video);

    const onTime = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      const remaining = video.duration - video.currentTime;
      const fade = remaining < 0.55 ? (0.55 - remaining) / 0.55 : 0;
      setVeil(Math.min(0.9, fade * 0.9));
    };
    const onEnded = () => {
      try {
        video.currentTime = 0;
      } catch {
        /* ignore */
      }
      void video.play().catch(() => {});
      setVeil(0);
    };

    video.addEventListener('timeupdate', onTime);
    video.addEventListener('ended', onEnded);
    return () => {
      observer.disconnect();
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('ended', onEnded);
    };
  }, [light, activeRate]);

  if (light) {
    return (
      <div className={cn('pointer-events-none relative overflow-hidden', className)} aria-hidden>
        <video
          ref={singleRef}
          className={cn('absolute inset-0 h-full w-full object-cover', videoClassName)}
          src={src}
          poster={poster}
          muted
          playsInline
          preload={preload}
          disablePictureInPicture
          {...WEBKIT_PLAYSINLINE}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[#050507]"
          style={{ opacity: veil, transition: 'opacity 220ms linear' }}
        />
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden', className)} aria-hidden>
      <video
        ref={aRef}
        className={cn('absolute inset-0 h-full w-full object-cover', videoClassName)}
        src={src}
        poster={poster}
        muted
        playsInline
        preload={preload}
        disablePictureInPicture
        {...WEBKIT_PLAYSINLINE}
        style={{ opacity: front === 'a' ? 1 : 0, transition: `opacity ${fadeMs}ms ease-in-out` }}
      />
      <video
        ref={bRef}
        className={cn('absolute inset-0 h-full w-full object-cover', videoClassName)}
        src={src}
        poster={poster}
        muted
        playsInline
        preload={preload}
        disablePictureInPicture
        {...WEBKIT_PLAYSINLINE}
        style={{ opacity: front === 'b' ? 1 : 0, transition: `opacity ${fadeMs}ms ease-in-out` }}
      />
    </div>
  );
}
