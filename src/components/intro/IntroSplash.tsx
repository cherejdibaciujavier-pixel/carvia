import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { INTRO_REPLAY_EVENT, hasSeenIntro, markIntroSeen } from '@/lib/introSplash';

/** Iris + dissolve out of the intro and into the hero. */
const IRIS = { duration: 0.65, ease: [0.22, 1, 0.36, 1] } as const;
const IRIS_OPEN = 'circle(140% at 50% 46%)';
const IRIS_CLOSED = 'circle(0% at 50% 46%)';

/**
 * Full-screen launch film. Plays once per session on the landing page, then
 * irises open onto the hero. Replayable from the header or footer.
 */
export function IntroSplash() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(() => pathname === '/' && !hasSeenIntro());
  const [videoFailed, setVideoFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const closingRef = useRef(false);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    markIntroSeen();
    setVisible(false);
  }, []);

  useEffect(() => {
    const replay = () => {
      if (pathname !== '/') return;
      closingRef.current = false;
      setVideoFailed(false);
      setPlaying(false);
      setVisible(true);
    };
    window.addEventListener(INTRO_REPLAY_EVENT, replay);
    return () => window.removeEventListener(INTRO_REPLAY_EVENT, replay);
  }, [pathname]);

  // A long clip must never trap the visitor: 7s ceiling, 1.2s if the file is
  // missing entirely (the branded plate still reads).
  useEffect(() => {
    if (!visible) return;
    const hardStop = window.setTimeout(close, videoFailed ? 1200 : 7000);
    return () => window.clearTimeout(hardStop);
  }, [visible, videoFailed, close]);

  // Lock the page behind the film so the hero is not scrolled mid-transition.
  useEffect(() => {
    if (!visible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="carvia-intro"
          role="dialog"
          aria-modal="true"
          aria-label="Infricar launch intro"
          className="fixed inset-0 z-[200] overflow-hidden bg-obsidian"
          initial={{ opacity: 1, clipPath: IRIS_OPEN }}
          animate={{ opacity: 1, clipPath: IRIS_OPEN }}
          exit={{ opacity: 0, clipPath: IRIS_CLOSED, scale: 1.04, filter: 'blur(7px)' }}
          transition={IRIS}
        >
          {!videoFailed ? (
            <video
              className="absolute inset-0 h-full w-full object-cover"
              src="/media/higgsfield/intro-boot.mp4"
              poster="/media/higgsfield/hero-showroom-poster.jpg"
              autoPlay
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              {...({ 'webkit-playsinline': 'true' } as Record<string, string>)}
              onPlaying={() => setPlaying(true)}
              onEnded={close}
              onError={() => setVideoFailed(true)}
            />
          ) : null}

          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_46%,rgba(7,7,9,0.15),rgba(7,7,9,0.72)_58%,rgba(7,7,9,0.97)_100%)]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/85 via-transparent to-obsidian" />
          <div className="grid-lines pointer-events-none absolute inset-0 opacity-25" />

          <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
              className="flex flex-col items-center"
            >
              <Logo />
              <p className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0b0c10]/70 px-3 py-1 text-[11.5px] uppercase tracking-[0.10em] text-slate-400 backdrop-blur-xl">
                <Sparkles className="h-2.5 w-2.5 text-telemetry-cyan" />
                Automotive intelligence
              </p>
              <h1 className="mt-5 max-w-lg font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-5xl">
                Every kilometre.
                <br />
                <span className="metal-text">Understood.</span>
              </h1>
            </motion.div>

            <div className="mt-10 w-full max-w-[240px]">
              <div className="h-px w-full overflow-hidden bg-white/10">
                <motion.div
                  className="h-px bg-gradient-to-r from-telemetry-cyan to-telemetry-emerald"
                  initial={{ width: '4%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 2.6, ease: 'easeInOut' }}
                />
              </div>
              <p className="mt-3 text-[11.5px] uppercase tracking-[0.10em] text-slate-500">
                {playing ? 'Calibrating cockpit' : 'Waking the garage'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={close}
            className="focus-ring absolute bottom-8 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/12 bg-black/50 px-4 py-2 text-[11.5px] text-slate-300 backdrop-blur-xl transition-colors hover:border-telemetry-cyan/40 hover:text-porcelain"
          >
            Skip intro
            <ChevronRight className="h-3 w-3" />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
