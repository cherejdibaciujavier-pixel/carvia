import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'focus-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors duration-300 disabled:pointer-events-none disabled:opacity-45 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary: 'bg-[#ECEEF2] text-[#08090C] hover:bg-white',
        secondary:
          'border border-white/[0.08] bg-[#0F1116] text-[#ECEEF2] hover:border-white/[0.16] hover:bg-white/[0.04]',
        outline:
          'border border-white/15 bg-transparent text-[#ECEEF2] hover:border-white/30 hover:bg-white/[0.04]',
        ghost: 'text-[#949BA8] hover:bg-white/[0.05] hover:text-[#ECEEF2]',
        danger:
          'border border-telemetry-crimson/30 bg-telemetry-crimson/10 text-telemetry-crimson hover:bg-telemetry-crimson/20',
        premium: 'bg-[#ECEEF2] text-[#08090C] hover:bg-white',
      },
      size: {
        sm: 'h-8 px-3.5 text-xs',
        md: 'h-10 px-5 text-sm',
        lg: 'h-12 px-6 text-[15px]',
        icon: 'h-10 w-10',
        'icon-sm': 'h-8 w-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  ),
);
Button.displayName = 'Button';

export { buttonVariants };
