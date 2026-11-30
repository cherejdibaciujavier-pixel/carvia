import { motion } from 'framer-motion';
import type { ConsumptionPoint } from '@/lib/fuel';
import { cn } from '@/lib/utils';

interface FuelTrendChartProps {
  points: ConsumptionPoint[];
  className?: string;
  height?: number;
}

export function FuelTrendChart({ points, className, height = 170 }: FuelTrendChartProps) {
  if (!points.length) {
    return (
      <div className={cn('flex h-40 flex-col items-center justify-center gap-2 text-center', className)}>
        <p className="text-xs text-slate-500">Two full-tank refuels unlock real-world L/100km.</p>
      </div>
    );
  }

  const max = Math.max(...points.map((point) => point.l100), 1) * 1.2;
  const minPrice = Math.min(...points.map((point) => point.pricePerLiter));
  const maxPrice = Math.max(...points.map((point) => point.pricePerLiter));
  const priceRange = Math.max(0.001, maxPrice - minPrice);
  const usableHeight = height - 40;

  return (
    <div className={cn('w-full', className)}>
      <div className="flex h-[170px] items-end gap-1.5" style={{ height }}>
        {points.map((point, index) => {
          const barHeight = Math.max(6, (point.l100 / max) * usableHeight);
          const priceY = usableHeight - ((point.pricePerLiter - minPrice) / priceRange) * (usableHeight * 0.7);
          return (
            <div key={`${point.date}-${index}`} className="group relative flex flex-1 flex-col items-center justify-end">
              <span className="absolute -top-1 whitespace-nowrap rounded-md border border-white/10 bg-black/80 px-1.5 py-0.5 font-num text-[11.5px] text-slate-200 opacity-0 transition-opacity group-hover:opacity-100">
                {point.l100.toFixed(1)} L/100 · €{point.pricePerLiter.toFixed(3)}
              </span>
              <motion.div
                className="w-full max-w-[22px] rounded-t-md bg-gradient-to-t from-telemetry-cyan/15 via-telemetry-cyan/40 to-telemetry-cyan/80"
                initial={{ height: 0 }}
                whileInView={{ height: barHeight }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
              />
              <span
                className="absolute h-1.5 w-1.5 rounded-full bg-telemetry-amber shadow-[0_0_8px_rgba(245,158,11,0.8)]"
                style={{ bottom: priceY }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between font-num text-[11.5px] text-slate-500">
        <span>{points[0].label}</span>
        <span className="text-slate-400">
          Avg {Math.round((points.reduce((sum, p) => sum + p.l100, 0) / points.length) * 10) / 10} L/100 km
        </span>
        <span>{points[points.length - 1].label}</span>
      </div>
    </div>
  );
}
