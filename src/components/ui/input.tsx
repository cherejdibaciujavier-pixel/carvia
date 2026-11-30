import { forwardRef, type InputHTMLAttributes, type LabelHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const fieldStyles =
  'w-full rounded-2xl border border-white/10 bg-black/40 px-4 text-[16px] text-porcelain placeholder:text-slate-500 transition-colors focus:border-white/40 focus:outline-none focus:ring-4 focus:ring-white/[0.06] disabled:opacity-50 sm:text-[15px]';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(fieldStyles, 'h-12', className)} {...props} />
  ),
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(fieldStyles, 'min-h-[92px] py-3', className)} {...props} />
  ),
);
Textarea.displayName = 'Textarea';

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        'mb-2 block text-[11.5px] font-medium uppercase tracking-[0.10em] text-silver',
        className,
      )}
      {...props}
    />
  );
}
