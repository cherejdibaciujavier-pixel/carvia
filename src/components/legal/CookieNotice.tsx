import { AnimatePresence, motion } from 'framer-motion';
import { Cookie } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  DEFAULT_CONSENT,
  OPEN_COOKIE_PREFERENCES_EVENT,
  readConsent,
  writeConsent,
} from '@/lib/consent';
import { cn } from '@/lib/utils';

/**
 * Consent is opt-in: nothing optional loads before a choice, and the default is
 * essential storage only. Both primary actions share the same size and weight
 * so neither is visually favoured.
 */
export function CookieNotice() {
  const location = useLocation();
  const [visible, setVisible] = useState(() => readConsent() === null);

  const inCockpit = location.pathname.startsWith('/app') || location.pathname.startsWith('/demo');

  useEffect(() => {
    const reopen = () => setVisible(true);
    window.addEventListener(OPEN_COOKIE_PREFERENCES_EVENT, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_PREFERENCES_EVENT, reopen);
  }, []);

  const persist = (analytics: boolean, marketing: boolean) => {
    writeConsent({ necessary: true, analytics, marketing });
    setVisible(false);
    window.dispatchEvent(new Event('carvia:consent-updated'));
  };

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          role="region"
          aria-label="Cookie notice"
          className={cn(
            'fixed inset-x-0 z-[140] border-t border-white/10 bg-[#050507]/95 backdrop-blur-xl',
            inCockpit ? 'bottom-16 sm:bottom-0' : 'bottom-0',
          )}
        >
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                <Cookie className="h-3.5 w-3.5 text-telemetry-cyan" />
              </span>
              <p className="text-[11.5px] leading-relaxed text-slate-400">
                <span className="text-porcelain">Strictly necessary storage is always on.</span>{' '}
                It keeps you signed in and remembers this choice. Analytics and affiliate
                attribution stay off unless you accept all.{' '}
                <Link to="/cookies" className="text-telemetry-cyan hover:underline">
                  Cookie Policy
                </Link>
              </p>
            </div>

            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="flex-1 sm:flex-none"
                onClick={() => persist(DEFAULT_CONSENT.analytics, DEFAULT_CONSENT.marketing)}
              >
                Essential only
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="flex-1 sm:flex-none"
                onClick={() => persist(true, true)}
              >
                Accept all
              </Button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
