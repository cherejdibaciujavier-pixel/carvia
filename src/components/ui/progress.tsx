import { cn } from '@/lib/utils';

interface ProgressProps {
  value: number;
  tone?: 'cyan' | 'emerald' | 'amber' | 'crimson';
  className?: string;
  label?: string;
}

const toneClass: Record<NonNullable<ProgressProps['tone']>, string> = {
  cyan: 'from-telemetry-cyan/80 to-telemetry-cyan',
  emerald: 'from-telemetry-emerald/70 to-telemetry-emerald',
  amber: 'from-telemetry-amber/70 to-telemetry-amber',
  crimson: 'from-telemetry-crimson/70 to-telemetry-crimson',
};

export function Progress({ value, tone = 'cyan', className, label }: ProgressProps) {
  const width = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(width)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}
    >
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', toneClass[tone])}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}
