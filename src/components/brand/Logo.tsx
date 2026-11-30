import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-[11px] border border-white/15 bg-gradient-to-br from-[#16181d] via-[#0a0b0e] to-[#050507] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="h-6 w-6" aria-hidden>
        <defs>
          <linearGradient id="carvia-mark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        <path
          d="M29 12.5c-2.1-2.4-5-3.7-8.2-3.7-6.2 0-11 4.8-11 11s4.8 11 11 11c3.3 0 6.2-1.4 8.3-3.8"
          fill="none"
          stroke="url(#carvia-mark)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M23 20h8" stroke="url(#carvia-mark)" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span
            className="font-display text-[15px] font-medium tracking-[0.24em] text-porcelain"
            translate="no"
          >
            INFRICAR
          </span>
          <span
            className="mt-1 text-[8.5px] uppercase tracking-[0.3em] text-slate-500"
            translate="no"
          >
            {t.tagline}
          </span>
        </span>
      ) : null}
    </span>
  );
}
