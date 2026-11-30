import { cn } from '@/lib/utils';

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label: string;
  suffix?: string;
  className?: string;
}

export function Slider({ value, min, max, step = 1, onChange, label, suffix, className }: SliderProps) {
  const progress = ((value - min) / (max - min)) * 100;
  return (
    <div className={cn('w-full', className)}>
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-[11.5px] font-medium uppercase tracking-[0.10em] text-silver">
          {label}
        </span>
        <span className="font-num text-sm text-porcelain">
          {value}
          {suffix ? <span className="ml-1 text-silver">{suffix}</span> : null}
        </span>
      </div>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="range-cyan w-full"
        style={{ ['--range-progress' as string]: `${progress}%` }}
      />
    </div>
  );
}
