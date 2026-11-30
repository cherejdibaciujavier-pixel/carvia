import { Fuel, Loader2, RefreshCw } from 'lucide-react';
import type { Dict } from '@/i18n/types';
import { formatPricePerLiter, formatStationDistance } from '@/i18n/format';
import type { GeoFailure, NearbyStation } from '@/lib/fuelStations';
import { cn } from '@/lib/utils';

interface StationPickerProps {
  fuel: Dict['fuel'];
  stations: NearbyStation[];
  locating: boolean;
  loading: boolean;
  failure: GeoFailure | null;
  lookupEmpty: boolean;
  selectedKey: string | null;
  onSelect: (station: NearbyStation) => void;
  onRetry: () => void;
}

const sourceLabel = (fuel: Dict['fuel'], source: NearbyStation['priceSource']) => {
  if (source === 'live') return fuel.nearby.live;
  if (source === 'community') return fuel.nearby.community;
  if (source === 'average') return fuel.nearby.average;
  return '';
};

/**
 * Stations within 5 km of the driver, sorted by distance. A tap hands the name
 * and the known pump price back to the refuel form.
 */
export function StationPicker({
  fuel,
  stations,
  locating,
  loading,
  failure,
  lookupEmpty,
  selectedKey,
  onSelect,
  onRetry,
}: StationPickerProps) {
  const busy = locating || loading;

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11.5px] font-medium uppercase tracking-[0.10em] text-silver">
          {fuel.nearby.title}
        </p>
        <button
          type="button"
          onClick={onRetry}
          disabled={busy}
          className="focus-ring flex items-center gap-1.5 rounded-full px-2 py-1 text-[10.5px] text-[#68707E] transition-colors hover:text-porcelain disabled:opacity-40"
        >
          <RefreshCw className={cn('h-3 w-3', busy && 'animate-spin')} />
          {fuel.nearby.retry}
        </button>
      </div>

      {busy ? (
        <p className="mt-3 flex items-center gap-2 text-[11.5px] text-[#68707E]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {fuel.nearby.loading}
        </p>
      ) : null}

      {!busy && failure ? (
        <div className="mt-3">
          <p className="text-[12px] text-porcelain">
            {failure === 'denied' ? fuel.nearby.denied : fuel.nearby.unavailable}
          </p>
          <p className="mt-1 text-[11.5px] leading-[1.6] text-[#68707E]">{fuel.nearby.deniedHint}</p>
        </div>
      ) : null}

      {!busy && !failure && lookupEmpty ? (
        <p className="mt-3 text-[11.5px] leading-[1.6] text-[#68707E]">{fuel.nearby.empty}</p>
      ) : null}

      {!busy && !failure && stations.length ? (
        <div className="cn-hide-scrollbar mt-2.5 max-h-[186px] space-y-1 overflow-y-auto">
          {stations.map((entry) => {
            const selected = entry.key === selectedKey;
            return (
              <button
                key={entry.key}
                type="button"
                onClick={() => onSelect(entry)}
                aria-pressed={selected}
                className={cn(
                  'focus-ring flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors',
                  selected
                    ? 'border-telemetry-emerald/30 bg-telemetry-emerald/[0.07]'
                    : 'border-transparent hover:border-white/[0.08] hover:bg-white/[0.03]',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                    selected
                      ? 'border-telemetry-emerald/30 bg-telemetry-emerald/10'
                      : 'border-white/[0.08] bg-white/[0.02]',
                  )}
                >
                  <Fuel
                    className={cn(
                      'h-3.5 w-3.5',
                      selected ? 'text-telemetry-emerald' : 'text-[#68707E]',
                    )}
                  />
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    translate="no"
                    className="block truncate text-[12px] text-porcelain"
                  >
                    {entry.name}
                  </span>
                  <span className="block truncate text-[10.5px] text-[#68707E]">
                    {entry.brand}
                    <span className="mx-1 text-white/20">·</span>
                    {formatStationDistance(entry.distanceKm)}
                  </span>
                </span>

                <span className="shrink-0 text-right">
                  {entry.price ? (
                    <>
                      <span className="font-num block text-[12px] text-porcelain">
                        {formatPricePerLiter(entry.price)}
                      </span>
                      <span className="block text-[9.5px] text-[#68707E]">
                        {sourceLabel(fuel, entry.priceSource)}
                      </span>
                    </>
                  ) : (
                    <span className="text-[10.5px] text-[#68707E]">{fuel.nearby.noPrice}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
