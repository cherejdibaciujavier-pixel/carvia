import { useEffect, type RefObject } from 'react';

interface AutoPauseOptions {
  /** When false the video is only paused off-screen, never resumed (scrubbed clips). */
  resume?: boolean;
}

/**
 * Stops off-screen cinematic plates from decoding. Every background clip in the
 * app goes through this so four videos are never decoded at once.
 */
export function useAutoPauseVideo(
  ref: RefObject<HTMLVideoElement>,
  { resume = true }: AutoPauseOptions = {},
) {
  useEffect(() => {
    const video = ref.current;
    if (!video || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (resume) {
            void video.play().catch(() => {
              /* autoplay may be blocked until the first gesture */
            });
          }
          return;
        }
        video.pause();
      },
      { threshold: 0.01, rootMargin: '160px 0px' },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [ref, resume]);
}
