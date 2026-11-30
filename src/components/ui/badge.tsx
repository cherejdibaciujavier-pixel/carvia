import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 text-[11px] font-medium',
  {
    variants: {
      tone: {
        default: 'text-zinc-500',
        cyan: 'text-telemetry-cyan/85',
        emerald: 'text-telemetry-emerald/85',
        amber: 'text-telemetry-amber/85',
        crimson: 'text-telemetry-crimson/85',
        premium: 'text-amber-200/85',
      },
    },
    defaultVariants: { tone: 'default' },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
