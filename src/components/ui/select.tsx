import { ChevronDown } from 'lucide-react';
import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, placeholder, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          'h-12 w-full appearance-none rounded-2xl border border-white/10 bg-black/50 pl-4 pr-11 text-[16px] text-porcelain transition-colors focus:border-white/40 focus:outline-none focus:ring-4 focus:ring-white/[0.06] disabled:opacity-45 sm:text-[15px]',
          className,
        )}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled className="bg-[#0d0d12] text-slate-400">
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            className="bg-[#0d0d12] text-porcelain"
          >
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-silver" />
    </div>
  ),
);
Select.displayName = 'Select';
