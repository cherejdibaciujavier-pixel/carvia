import { motion } from 'framer-motion';
import { Fuel, Plus, ScanLine, TriangleAlert } from 'lucide-react';
import { useMemo } from 'react';
import { AmbientVideo } from '@/components/effects/AmbientVideo';
import { FuelTrendChart } from '@/components/charts/FuelTrendChart';
import { TripConfirmBanner } from '@/components/trips/TripConfirmBanner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  averageConsumption,
  averagePrice,
  consumptionSeries,
  estimatedRangeKm,
  spendInLastDays,
  totalFuelCost,
} from '@/lib/fuel';
import { useGarage } from '@/lib/store';
import type { GpsTelemetry } from '@/lib/telemetry';
import { cn, formatDate, formatEuro, formatEuroCents, formatKm, formatNumber } from '@/lib/utils';

interface FuelTripsTabProps {
  gpsEnabled: boolean;
  onGpsChange: (enabled: boolean) => void;
  telemetry: GpsTelemetry;
  onLogFuel: () => void;
}

export function FuelTripsTab({
  gpsEnabled,
  onGpsChange,
  telemetry,
  onLogFuel,
}: FuelTripsTabProps) {
  const { activeVehicle, fuelFor, tripsFor, isPremium, confirmTrip, dismissTrip } = useGarage();

  const logs = activeVehicle ? fuelFor(activeVehicle.id) : [];
  const trips = activeVehicle ? tripsFor(activeVehicle.id) : [];
  const consumption = averageConsumption(logs);
  const price = averagePrice(logs);
  const series = useMemo(() => consumptionSeries(logs), [logs]);
  const pendingTrips = trips.filter((trip) => trip.status === 'pending_confirmation');
  const sortedLogs = useMemo(
    () => [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [logs],
  );
  const sortedTrips = useMemo(
    () => [...trips].sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime()),
    [trips],
  );

  if (!activeVehicle) {
    return (
      <section className="relative min-h-[320px] overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]">
        <AmbientVideo
          src="/media/higgsfield/tunnel-horizon.mp4"
          poster="/media/higgsfield/tunnel-horizon-poster.jpg"
          opacity={0.4}
          scrim="left"
        />
        <div className="relative flex min-h-[320px] max-w-xl flex-col justify-center p-6 md:p-8">
          <p className="text-[12px] text-[#949BA8]">Fuel and trips</p>
          <h1 className="mt-2 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-3xl">
            Add a vehicle to read the road.
          </h1>
          <p className="mt-3 text-[13.5px] leading-[1.65] text-[#949BA8]">
            Consumption, spend and detected journeys appear here once your garage has its first car.
          </p>
        </div>
      </section>
    );
  }

  const gpsStatus = telemetry.error
    ? 'error'
    : telemetry.tripActive
      ? 'trip'
      : telemetry.watching
        ? 'live'
        : 'idle';
  const distanceOwned = activeVehicle.current_mileage - (activeVehicle.purchase_mileage ?? 0);

  return (
    <div className="space-y-8">
      {pendingTrips.map((trip) => (
        <TripConfirmBanner key={trip.id} trip={trip} />
      ))}

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative min-h-[190px] overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]"
      >
        <AmbientVideo
          src="/media/higgsfield/tunnel-horizon.mp4"
          poster="/media/higgsfield/tunnel-horizon-poster.jpg"
          opacity={0.4}
          scrim="left"
        />
        <div className="relative p-6 md:p-8">
          <p className="text-[12px] text-[#949BA8]">Fuel and trips</p>
          <h1 className="mt-2 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-3xl">
            Everything the road costs.
          </h1>
          <p className="mt-2 text-[12.5px] text-[#949BA8]">
            {activeVehicle.make} {activeVehicle.model} · {formatKm(activeVehicle.current_mileage)}
          </p>

          <div className="mt-6 grid max-w-2xl grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
            {[
              {
                label: 'Consumption',
                value: consumption ? consumption.toFixed(1) : 'N/A',
                suffix: 'L/100',
              },
              {
                label: '30-day spend',
                value: formatEuro(spendInLastDays(logs, 30)),
                suffix: '',
              },
              {
                label: 'Distance',
                value: formatNumber(distanceOwned),
                suffix: 'km',
              },
              {
                label: 'Average price',
                value: price ? formatEuroCents(price) : 'N/A',
                suffix: '/L',
              },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-[11px] text-[#68707E]">{stat.label}</p>
                <p className="font-num mt-2 text-[20px] text-porcelain">
                  {stat.value}
                  {stat.suffix ? <span className="num-unit ml-1">{stat.suffix}</span> : null}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button onClick={onLogFuel} size="sm">
              <Plus className="h-3.5 w-3.5" />
              Log fuel
            </Button>
            <Button onClick={onLogFuel} size="sm" variant="secondary">
              <ScanLine className="h-3.5 w-3.5" />
              Scan receipt
            </Button>
            <span className="text-[11px] text-[#68707E]">
              {logs.length} refuels · {formatKm(estimatedRangeKm(logs) || 0)} range
            </span>
          </div>
        </div>
      </motion.section>

      <div className="grid gap-8 border-t border-white/[0.06] pt-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
        <section>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[12px] text-[#949BA8]">Consumption and price</h2>
              <p className="mt-1 text-[11.5px] text-[#68707E]">
                Bars are L/100 km between full tanks. Dots are €/L.
              </p>
            </div>
            <span className="shrink-0 text-[11px] text-[#68707E]">Full to full</span>
          </div>
          <div className="mt-4">
            <FuelTrendChart points={series} />
          </div>
        </section>

        <section className="lg:border-l lg:border-white/[0.06] lg:pl-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[12px] text-[#949BA8]">Automatic detection</h2>
              <p className="mt-1 text-[11.5px] text-[#68707E]">
                Opt-in geolocation, processed on this device.
              </p>
            </div>
            <span
              className={cn(
                'flex shrink-0 items-center gap-1.5 text-[11px]',
                gpsStatus === 'trip'
                  ? 'text-telemetry-cyan/90'
                  : gpsStatus === 'live'
                    ? 'text-telemetry-emerald/90'
                    : gpsStatus === 'error'
                      ? 'text-telemetry-crimson/90'
                      : 'text-[#68707E]',
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {gpsStatus === 'trip'
                ? 'Trip active'
                : gpsStatus === 'live'
                  ? 'Listening'
                  : gpsStatus === 'error'
                    ? 'Error'
                    : 'Idle'}
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 border-t border-white/[0.06] pt-4">
            <div>
              <p className="text-[12.5px] text-porcelain">Trip and station detection</p>
              <p className="mt-0.5 text-[11.5px] text-[#68707E]">
                Starts above 22 km/h. Stops after 3 min below 3 km/h.{!isPremium ? ' Pro.' : ''}
              </p>
            </div>
            <Switch
              checked={gpsEnabled && isPremium}
              disabled={!isPremium}
              onCheckedChange={(checked) => onGpsChange(checked)}
              label="Automatic GPS trip detection"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-6 border-t border-white/[0.06] pt-4">
            <div>
              <p className="text-[11px] text-[#68707E]">Speed</p>
              <p className="font-num mt-1.5 text-[18px] text-porcelain">
                {telemetry.speedKmh}
                <span className="num-unit ml-1">km/h</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#68707E]">Trip distance</p>
              <p className="font-num mt-1.5 text-[18px] text-porcelain">
                {telemetry.distanceKm.toFixed(1)}
                <span className="num-unit ml-1">km</span>
              </p>
            </div>
          </div>

          {telemetry.error ? (
            <p className="mt-3 flex items-start gap-1.5 text-[11.5px] leading-[1.6] text-telemetry-amber">
              <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" />
              {telemetry.error}
            </p>
          ) : (
            <p className="mt-3 text-[11.5px] leading-[1.65] text-[#68707E]">
              Detection stays active across cockpit tabs while the app is open. Browsers can pause
              geolocation in the background. Nothing leaves this device except an anonymous Overpass
              station query.
            </p>
          )}
        </section>
      </div>

      <div className="grid gap-8 border-t border-white/[0.06] pt-8 lg:grid-cols-2 lg:gap-10">
        <section>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[12px] text-[#949BA8]">Detected trips</h2>
              <p className="mt-1 text-[11.5px] text-[#68707E]">{trips.length} journeys in the log</p>
            </div>
            <span className="text-[11px] text-[#68707E]">
              {formatEuro(totalFuelCost(logs))} lifetime fuel
            </span>
          </div>

          {sortedTrips.length ? (
            <div className="mt-4 divide-y divide-white/[0.06] border-t border-white/[0.06]">
              {sortedTrips.slice(0, 8).map((trip) => (
                <div key={trip.id} className="flex items-center gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] text-porcelain">
                      +{trip.detected_distance_km.toFixed(1)} km
                      <span className="ml-2 text-[11px] text-[#68707E]">
                        {formatDate(trip.start_time)}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#68707E]">
                      {new Date(trip.start_time).toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      -{' '}
                      {new Date(trip.end_time).toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  {trip.status === 'pending_confirmation' ? (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => confirmTrip(trip.id)}
                        className="rounded-full bg-[#ECEEF2] px-2.5 py-1 text-[11px] font-semibold text-[#08090C]"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissTrip(trip.id)}
                        className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[11px] text-[#949BA8]"
                      >
                        Dismiss
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-[#68707E]">
                      {trip.status === 'confirmed' ? 'Added' : 'Dismissed'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 border-t border-white/[0.06] py-10 text-center">
              <p className="text-[12px] text-[#68707E]">
                No GPS trips yet. Enable detection, or switch vehicles to see their journey logs.
              </p>
            </div>
          )}
        </section>

        <section className="lg:border-l lg:border-white/[0.06] lg:pl-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[12px] text-[#949BA8]">Refuel history</h2>
              <p className="mt-1 text-[11.5px] text-[#68707E]">{logs.length} entries</p>
            </div>
            <span className="text-[11px] text-[#68707E]">Full and partial tanks</span>
          </div>

          {sortedLogs.length ? (
            <div className="cn-hide-scrollbar mt-4 max-h-[360px] divide-y divide-white/[0.06] overflow-y-auto border-t border-white/[0.06]">
              {sortedLogs.slice(0, 10).map((log) => (
                <div key={log.id} className="flex items-center gap-3 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] text-porcelain">
                      <span className="font-num">{log.liters.toFixed(1)} L</span> · {log.station_name}
                    </p>
                    <p className="font-num text-[11px] text-[#68707E]">
                      {formatDate(log.date)} · {formatKm(log.mileage)} ·{' '}
                      {formatEuroCents(log.price_per_liter)}/L
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-num text-[12px] text-[#949BA8]">{formatEuro(log.total_cost)}</p>
                    {!log.is_full_tank ? (
                      <span className="text-[10.5px] text-[#68707E]">Partial</span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 border-t border-white/[0.06] py-10 text-center">
              <Fuel className="mx-auto h-4 w-4 text-[#68707E]" />
              <p className="mt-2 text-[12px] text-[#68707E]">No refuels logged for this vehicle yet.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
