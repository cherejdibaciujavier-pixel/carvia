import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { Camera, RotateCcw, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePhotoFraming } from '@/lib/photoFraming';
import type { Vehicle } from '@/lib/types';
import { cn } from '@/lib/utils';

/** `scroll` scrubs the door clip from page scroll, `play` runs it once (cockpit tab). */
export type GarageRevealMode = 'scroll' | 'play';

interface GarageRevealStageProps {
  vehicle: Vehicle;
  photoUrl?: string | null;
  health: number;
  estimatedValue: number;
  onUpload?: () => void;
  mode?: GarageRevealMode;
}

/** The clip finishes fully open at 84 % of the sprung travel. */
const DOOR_END = 0.84;
/** Cross-dissolve only starts once the door has finished its full lift. */
const DISSOLVE_FROM = 0.84;
const DISSOLVE_TO = 1;
/** Actual video ratio that unlocks the car: no reveal over a half-open door. */
const REVEAL_GATE_FROM = 0.82;
const REVEAL_GATE_TO = 0.98;
/** Smallest seek worth issuing; bigger deltas get lerped so scrubbing never chokes. */
const SEEK_EPSILON = 0.015;
/** Per-frame easing for the video seek target; the spring supplies the weight. */
const SEEK_LERP = 0.34;
/** Native rate for the one-shot cockpit playback. */
const PLAY_RATE = 1.25;
/** Color grade that pulls the warm garage into the obsidian palette. */
const DOOR_GRADE = 'brightness(0.68) contrast(1.12) saturate(0.75)';
/** Multi-edge feathering so the full-frame photo melts into #050507. */
const PHOTO_MASK =
  'radial-gradient(ellipse 96% 92% at 50% 48%, #000 48%, rgba(0,0,0,0.86) 72%, rgba(0,0,0,0.3) 90%, transparent 100%)';
/** Vertical seam fade shared by every video section. */
const SEAM_FADE =
  'bg-[linear-gradient(to_bottom,#050507_0%,transparent_22%,transparent_78%,#050507_100%)]';
const WEBKIT_PLAYSINLINE = { 'webkit-playsinline': 'true' } as Record<string, string>;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function GarageRevealStage({
  vehicle,
  photoUrl,
  onUpload,
  mode = 'scroll',
}: GarageRevealStageProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const doorVideoRef = useRef<HTMLVideoElement>(null);
  const isPlay = mode === 'play';

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    // Wait until the garage is clearly on screen, finish near the viewport centre.
    offset: ['start 82%', 'center 46%'],
  });
  /** Heavy mechanical follow-through: the door trails the scroll and settles with weight. */
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 36,
    damping: 17,
    mass: 0.95,
  });
  /** One-shot cockpit playback ratchets its own progress. */
  const playProgress = useMotionValue(0);
  const progress = isPlay ? playProgress : smoothProgress;
  /** 0 = door, 1 = car photo. Driven by sprung scroll AND real video position. */
  const reveal = useMotionValue(0);
  const doorFailedRef = useRef(false);
  const [doorFailed, setDoorFailed] = useState(false);
  const [framing] = usePhotoFraming(vehicle.id);

  /* --------------------------------------------- one rAF loop for scrub + lerp */
  useEffect(() => {
    let frame = 0;

    const tick = () => {
      const video = doorVideoRef.current;
      const duration = video && Number.isFinite(video.duration) ? video.duration : 0;
      const scrubReady = Boolean(video && duration > 0 && video.readyState >= 2);

      // Sprung scroll drives the door; in play mode the clip ratchets itself.
      const raw = isPlay ? playProgress.get() : smoothProgress.get();

      if (isPlay) {
        if (video && duration > 0) {
          const ratio = clamp01(video.currentTime / duration);
          if (Math.abs(ratio - playProgress.get()) > 0.0002) playProgress.set(ratio);
        }
      } else if (scrubReady && video) {
        // 0 → 0.84 of the sprung travel runs the whole clip: fully open, then dissolve.
        const targetTime = clamp01(raw / DOOR_END) * duration;
        const delta = targetTime - video.currentTime;
        if (!video.seeking && Math.abs(delta) > SEEK_EPSILON) {
          const sought = video.currentTime + delta * SEEK_LERP;
          try {
            video.currentTime = Math.min(Math.max(sought, 0), duration);
          } catch {
            /* frame not ready yet; the next tick retries */
          }
        }
      }

      // The photo is gated on real playback position, not just scroll progress.
      const ratio = video && duration > 0 ? clamp01(video.currentTime / duration) : 0;
      let videoGate = 1;
      if (!doorFailedRef.current && scrubReady) {
        videoGate = clamp01((ratio - REVEAL_GATE_FROM) / (REVEAL_GATE_TO - REVEAL_GATE_FROM));
      } else if (isPlay) {
        videoGate = 0;
      }
      const scrollGate = isPlay
        ? 1
        : clamp01((raw - DISSOLVE_FROM) / (DISSOLVE_TO - DISSOLVE_FROM));
      reveal.set(Math.min(videoGate, scrollGate));

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlay, playProgress, smoothProgress]);

  /* ------------------------------- touch unlock: iOS needs one gesture to seek */
  useEffect(() => {
    const around = doorVideoRef.current;
    if (!around) return;

    let released = false;
    const unlock = () => {
      if (released) return;
      released = true;
      if (!around.paused && !isPlay) return;
      const attempt = around.play();
      if (attempt && typeof attempt.then === 'function') {
        attempt
          .then(() => {
            if (!isPlay) around.pause();
          })
          .catch(() => {
            /* stays paused; scroll scrubbing still paints frames */
          });
      }
    };

    const events = ['touchstart', 'pointerdown'] as const;
    events.forEach((name) => document.addEventListener(name, unlock, { once: true, passive: true }));
    return () => events.forEach((name) => document.removeEventListener(name, unlock));
  }, [isPlay]);

  /* -------------------------------------- cockpit mount: play the clip once */
  useEffect(() => {
    if (!isPlay) return;
    const video = doorVideoRef.current;
    if (!video) return;

    video.playbackRate = PLAY_RATE;
    try {
      video.currentTime = 0;
    } catch {
      /* metadata not ready yet */
    }
    const attempt = video.play();
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => undefined);

    return () => {
      video.pause();
    };
  }, [isPlay]);

  const replay = useCallback(() => {
    if (isPlay) {
      const video = doorVideoRef.current;
      if (!video) return;
      try {
        video.currentTime = 0;
      } catch {
        /* ignore */
      }
      playProgress.set(0);
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => undefined);
      return;
    }

    const host = sectionRef.current;
    if (!host) return;
    // Progress 0 is the section top meeting 82 % of the viewport.
    const top = host.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.82;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [isPlay, playProgress]);

  /* ------------------------------------------------------------- transforms */
  const doorOpacity = useTransform(reveal, [0, 1], [1, 0]);
  const lightOpacity = useTransform(progress, [0, DOOR_END], [0.9, 0.2]);
  const photoOpacity = reveal;
  const photoBrightness = useTransform(reveal, [0, 1], [0.55, 1]);
  const photoFilter = useTransform(photoBrightness, (value) => `brightness(${value}) saturate(1.02)`);
  const photoScale = useTransform(reveal, [0, 1], [1.04, 1]);

  return (
    <div
      ref={sectionRef}
      className="relative h-[82vh] w-full overflow-hidden bg-[#050507] md:h-[88vh]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_56%,rgba(56,189,248,0.08),rgba(5,5,7,0.75)_52%,#050507_82%)]" />

      {/* Light spilling under the rising sectional door. */}
      <motion.div
        style={{ opacity: lightOpacity }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[62%] bg-[radial-gradient(ellipse_at_50%_100%,rgba(255,196,128,0.3),rgba(56,189,248,0.1)_42%,transparent_74%)]"
      />

      {/* Door clip: paused frame scrubbed straight from scroll progress. */}
      <motion.div style={{ opacity: doorOpacity }} className="absolute inset-0 z-[3] overflow-hidden">
        <img
          src="/media/garage/garage-door.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: DOOR_GRADE }}
        />
        {doorFailed ? null : (
          <video
            ref={doorVideoRef}
            className="absolute inset-0 h-full w-full object-cover"
            src="/media/higgsfield/garage-door-reveal.mp4#t=0.001"
            poster="/media/higgsfield/garage-door-reveal-poster.jpg"
            muted
            playsInline
            preload="auto"
            autoPlay={false}
            disablePictureInPicture
            {...WEBKIT_PLAYSINLINE}
            style={{ filter: DOOR_GRADE }}
            onEnded={() => {
              if (isPlay) progress.set(1);
            }}
            onError={() => {
              doorFailedRef.current = true;
              setDoorFailed(true);
            }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,transparent_30%,rgba(5,5,7,0.55)_78%,#050507_100%)]" />
      </motion.div>

      {/* Full-bleed owner photo dissolving in as the door clears. */}
      <motion.div
        style={{ opacity: photoOpacity, scale: photoScale }}
        className="absolute inset-0 z-10"
      >
        {photoUrl ? (
          <div className="absolute inset-0 overflow-hidden">
            {/* Ambient colour bleed: the photo's own light soaks into the obsidian. */}
            <img
              src={photoUrl}
              alt=""
              aria-hidden
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl"
              style={{ objectPosition: `50% ${framing.positionY}%` }}
            />

            <div
              className="absolute inset-0"
              style={{
                filter: framing.studioMatch
                  ? 'brightness(0.90) contrast(1.06) saturate(0.96)'
                  : undefined,
              }}
            >
              <motion.img
                src={photoUrl}
                alt={`${vehicle.make} ${vehicle.model}`}
                draggable={false}
                className="h-full w-full object-cover"
                style={{
                  objectPosition: `50% ${framing.positionY}%`,
                  filter: photoFilter,
                  transform: `translate(${framing.offsetX * 100}%, ${
                    framing.offsetY * 100
                  }%) scale(${framing.scale})`,
                  maskImage: PHOTO_MASK,
                  WebkitMaskImage: PHOTO_MASK,
                }}
              />
            </div>

            {/* Four-edge feather: no straight photo border can ever read as a box. */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[16%] bg-gradient-to-b from-[#050507] to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-[#050507] via-[#050507]/70 to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 left-0 w-[14%] bg-gradient-to-r from-[#050507] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-[14%] bg-gradient-to-l from-[#050507] to-transparent" />
            {/* Overhead studio spotlight keeps daytime skies from flattening the stage. */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_6%,rgba(255,228,196,0.14),rgba(56,189,248,0.05)_32%,transparent_60%)]" />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center px-4">
            <div className="relative w-full max-w-md rounded-3xl border border-dashed border-white/15 bg-[#0b0c10]/80 p-6 text-center backdrop-blur-2xl">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                <Camera className="h-6 w-6 text-slate-500" strokeWidth={1.4} />
              </span>
              <p className="mt-4 font-display text-xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain">
                The garage is yours.
              </p>
              <p className="mx-auto mt-1.5 max-w-[280px] text-[11px] leading-relaxed text-slate-400">
                Add one real photo of your car. It emerges from the opening door into a dark studio,
                lit from above and wrapped in live telemetry.
              </p>
              {onUpload ? (
                <button
                  type="button"
                  onClick={onUpload}
                  className="focus-ring mt-5 inline-flex items-center gap-2 rounded-full bg-porcelain px-4 py-2.5 text-[11px] font-semibold text-obsidian transition-transform hover:scale-[1.02]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Your Car Photo
                </button>
              ) : null}
            </div>
          </div>
        )}

      </motion.div>

      {/* One seam fade for every frame: door, mid-dissolve and final photo. */}
      <div className={cn('pointer-events-none absolute inset-0 z-[12]', SEAM_FADE)} />

      <button
        type="button"
        onClick={replay}
        className="focus-ring absolute right-3 top-3 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/45 px-3 py-1.5 text-[9.5px] text-slate-200 backdrop-blur-xl transition-colors hover:text-porcelain active:scale-[0.98]"
      >
        <RotateCcw className="h-3 w-3" />
        Replay Reveal
      </button>
    </div>
  );
}
