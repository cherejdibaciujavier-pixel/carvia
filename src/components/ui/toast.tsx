import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, TriangleAlert, XCircle } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn, uid } from '@/lib/utils';

type ToastTone = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<ToastTone, { icon: ReactNode; ring: string }> = {
  success: {
    icon: <CheckCircle2 className="h-5 w-5 text-telemetry-emerald" />,
    ring: 'border-telemetry-emerald/25',
  },
  error: {
    icon: <XCircle className="h-5 w-5 text-telemetry-crimson" />,
    ring: 'border-telemetry-crimson/25',
  },
  warning: {
    icon: <TriangleAlert className="h-5 w-5 text-telemetry-amber" />,
    ring: 'border-telemetry-amber/25',
  },
  info: {
    icon: <Info className="h-5 w-5 text-telemetry-cyan" />,
    ring: 'border-telemetry-cyan/25',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Record<string, number>>({});

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
    if (timers.current[id]) {
      window.clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
  }, []);

  const toast = useCallback(
    ({ title, description, tone = 'info', duration = 5200 }: ToastInput) => {
      const id = uid('toast');
      setItems((current) => [...current.slice(-3), { id, title, description, tone }]);
      timers.current[id] = window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  useEffect(
    () => () => {
      Object.values(timers.current).forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  const value = useMemo(() => ({ toast, dismiss }), [dismiss, toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[150] flex flex-col items-center gap-2 px-4"
      >
        <AnimatePresence>
          {items.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className={cn(
                'glass-strong pointer-events-auto flex w-full max-w-sm items-start gap-3 border border-white/[0.08] bg-[#0B0C10]/95 p-4 text-porcelain shadow-2xl backdrop-blur-xl',
                item.description ? 'rounded-2xl' : 'rounded-full',
                toneStyles[item.tone].ring,
              )}
            >
              <div className="mt-0.5 shrink-0">{toneStyles[item.tone].icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-porcelain">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-silver">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(item.id)}
                className="text-silver transition-colors hover:text-porcelain"
              >
                ×
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
