import { useInView } from 'framer-motion';
import { useId, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface ChartPoint {
  label: string;
  value: number;
  projected?: boolean;
}

interface AreaChartProps {
  data: ChartPoint[];
  height?: number;
  color?: string;
  formatValue?: (value: number) => string;
  showAxis?: boolean;
  className?: string;
  animate?: boolean;
}

const PAD_TOP = 14;
const PAD_BOTTOM = 22;

export function AreaChart({
  data,
  height = 180,
  color = '#38bdf8',
  formatValue,
  showAxis = true,
  className,
  animate = true,
}: AreaChartProps) {
  const gradientId = useId().replace(/[:]/g, '');
  const chartRef = useRef<HTMLDivElement>(null);
  const inView = useInView(chartRef, { once: true, margin: '-40px' });

  const { linePath, areaPath, projectionPath, points, rawMin, rawMax, splitIndex } = useMemo(() => {
    const values = data.map((point) => point.value);
    if (!values.length) {
      return {
        linePath: '',
        areaPath: '',
        projectionPath: '',
        points: [] as { x: number; y: number }[],
        rawMin: 0,
        rawMax: 0,
        splitIndex: -1,
      };
    }
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const padding = Math.max(1, (rawMax - rawMin) * 0.18);
    const minValue = rawMin - padding;
    const maxValue = rawMax + padding;
    const usableHeight = height - PAD_TOP - PAD_BOTTOM;
    const denominator = Math.max(1, data.length - 1);

    const coords = data.map((point, index) => {
      const x = (index / denominator) * 100;
      const y =
        PAD_TOP + (1 - (point.value - minValue) / Math.max(1, maxValue - minValue)) * usableHeight;
      return { x, y };
    });

    const toPath = (list: { x: number; y: number }[]) =>
      list
        .map(
          (coord, index) =>
            `${index === 0 ? 'M' : 'L'} ${coord.x.toFixed(2)} ${coord.y.toFixed(2)}`,
        )
        .join(' ');

    const firstProjected = data.findIndex((point) => point.projected);
    const solidEnd = firstProjected === -1 ? coords.length : firstProjected;
    const solid = coords.slice(0, Math.max(2, solidEnd));
    const projection = firstProjected > 0 ? coords.slice(firstProjected - 1) : [];

    return {
      linePath: toPath(solid),
      areaPath: `${toPath(solid)} L 100 ${height - PAD_BOTTOM} L 0 ${height - PAD_BOTTOM} Z`,
      projectionPath: projection.length > 1 ? toPath(projection) : '',
      points: coords,
      rawMin,
      rawMax,
      splitIndex: firstProjected,
    };
  }, [data, height]);

  if (!data.length) {
    return (
      <div className={cn('flex h-40 items-center justify-center text-xs text-slate-500', className)}>
        No telemetry yet
      </div>
    );
  }

  const last = data[data.length - 1];
  const markerIndex = splitIndex > 0 ? splitIndex - 1 : data.length - 1;
  const marker = points[markerIndex];
  const lastLabel = data[markerIndex]?.label ?? last.label;

  return (
    <div className={cn('relative w-full', className)} ref={chartRef}>
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }}>
        <defs>
          <linearGradient id={`area-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="70%" stopColor={color} stopOpacity="0.04" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((fraction) => (
          <line
            key={fraction}
            x1="0"
            x2="100"
            y1={PAD_TOP + (height - PAD_TOP - PAD_BOTTOM) * fraction}
            y2={PAD_TOP + (height - PAD_TOP - PAD_BOTTOM) * fraction}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="0.4"
          />
        ))}

        <path
          d={areaPath}
          fill={`url(#area-${gradientId})`}
          style={{
            opacity: !animate || inView ? 1 : 0,
            transition: 'opacity 1s ease 0.25s',
          }}
        />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="1.1"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={!animate || inView ? 0 : 1}
          style={{
            transition: 'stroke-dashoffset 1.4s cubic-bezier(0.22, 1, 0.36, 1)',
            filter: `drop-shadow(0 0 6px ${color}66)`,
          }}
        />
        {projectionPath ? (
          <path
            d={projectionPath}
            fill="none"
            stroke={color}
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="2 2.4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            strokeDashoffset={!animate || inView ? 0 : 1}
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1) 0.5s' }}
          />
        ) : null}

        {marker ? (
          <>
            <line
              x1={marker.x}
              x2={marker.x}
              y1={marker.y}
              y2={height - PAD_BOTTOM}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.4"
              strokeDasharray="1.5 2"
            />
            <circle cx={marker.x} cy={marker.y} r="2.4" fill={color} />
            <circle cx={marker.x} cy={marker.y} r="4.4" fill={color} opacity="0.2" />
          </>
        ) : null}
      </svg>

      {showAxis ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between font-num text-[11.5px] text-slate-500">
            {/* The axis top is the real data maximum, never a padded guess. */}
            <span>{formatValue ? formatValue(rawMax) : Math.round(rawMax)}</span>
            <span>{last.projected ? 'Projected' : 'Recorded'}</span>
          </div>
          <div className="mt-1 flex justify-between gap-2 font-num text-[11.5px] text-slate-500">
            <span>{data[0].label}</span>
            {lastLabel !== data[0].label && lastLabel !== last.label ? (
              <span className="text-slate-400">{lastLabel}</span>
            ) : null}
            <span>{last.label !== data[0].label ? last.label : 'Now'}</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
