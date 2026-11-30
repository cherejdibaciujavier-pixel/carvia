import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowUpRight,
  CarFront,
  Download,
  Fuel,
  Gauge,
  Lock,
  MoreHorizontal,
  Plus,
  Wrench,
} from 'lucide-react';
import { AmbientVideo } from '@/components/effects/AmbientVideo';
import { AreaChart } from '@/components/charts/AreaChart';
import { AnimatedNumber } from '@/components/effects/AnimatedNumber';
import { EmptyGarage } from '@/components/onboarding/EmptyGarage';
import { TripConfirmBanner } from '@/components/trips/TripConfirmBanner';
import { Button } from '@/components/ui/button';
import { Money } from '@/components/ui/money';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/toast';
import { useUpgrade } from '@/components/billing/UpgradeModal';
import { VehiclePhotoStage } from '@/components/garage/VehiclePhotoStage';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { downloadVehicleHistoryCsv } from '@/lib/exportCsv';
import { monthlyDirectSpend } from '@/lib/spend';
import { useI18n } from '@/i18n';
import { useGarage } from '@/lib/store';
import { averageConsumption } from '@/lib/fuel';
import {
  nextServiceForecast,
  serviceStatuses,
  vehicleHealthScore,
  dueLabel,
} from '@/lib/maintenance';
import {
  depreciatedAmount,
  depreciationSeries,
  drivenKm,
  estimateValue,
  hasPurchasePrice,
  monthlyCostOfOwnership,
  projectedValueIn12Months,
  valueRetention,
} from '@/lib/depreciation';
import type { ServiceStatus, ServiceState } from '@/lib/maintenance';
import { cn, formatDate, formatEuro, formatKm, formatNumber } from '@/lib/utils';

const ResalePassportDialog = lazy(() =>
  import('@/components/passport/ResalePassportDialog').then((module) => ({
    default: module.ResalePassportDialog,
  })),
);

interface OverviewTabProps {
  onAddVehicle: () => void;
  onLogService: () => void;
  onLogFuel: () => void;
  onUpdateMileage: () => void;
  onOpenStudio: () => void;
  onOpenMaintenance: () => void;
  onSetPurchasePrice: () => void;
}

const stateTone: Record<ServiceState, 'emerald' | 'amber' | 'crimson' | 'default'> = {
  healthy: 'emerald',
  'due-soon': 'amber',
  overdue: 'crimson',
  baseline: 'default',
};

const stateLabel: Record<ServiceState, string> = {
  healthy: 'Optimal',
  'due-soon': 'Due soon',
  overdue: 'Overdue',
  baseline: 'No history',
};

function StatusRow({ status }: { status: ServiceStatus }) {
  const { serviceLabel } = useI18n();
  const tone =
    status.state === 'overdue' ? 'crimson' : status.state === 'due-soon' ? 'amber' : 'emerald';
  return (
    <div className="flex items-center gap-3 rounded-xl px-1 py-3">
      <span
        className={cn(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          status.state === 'overdue'
            ? 'bg-telemetry-crimson'
            : status.state === 'due-soon'
              ? 'bg-telemetry-amber'
              : 'bg-telemetry-emerald',
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-medium text-porcelain">
          {serviceLabel(status.rule.type)}
        </p>
        <p className="text-[11.5px] text-[#68707E]">{dueLabel(status)}</p>
      </div>
      <div className="w-16 shrink-0">
        <Progress value={status.health} tone={tone} label={`${status.rule.type} health`} />
      </div>
    </div>
  );
}

export function OverviewTab({
  onAddVehicle,
  onLogService,
  onLogFuel,
  onUpdateMileage,
  onOpenStudio,
  onOpenMaintenance,
  onSetPurchasePrice,
}: OverviewTabProps) {
  const { activeVehicle, maintenanceFor, fuelFor, tripsFor, entitlements } = useGarage();
  const { t } = useI18n();
  const { openUpgrade } = useUpgrade();
  const { toast } = useToast();
  const [passportOpen, setPassportOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  const heroCardRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroCardRef,
    offset: ['start end', 'end start'],
  });
  const heroScale = useTransform(heroScroll, [0, 0.5, 1], [0.95, 1, 1.03]);
  const heroRotateX = useTransform(heroScroll, [0, 0.5, 1], [4, 0, -3]);

  if (!activeVehicle) {
    return <EmptyGarage onAddVehicle={onAddVehicle} />;
  }

  const vehicle = activeVehicle;
  const logs = maintenanceFor(vehicle.id);
  const fuelLogs = fuelFor(vehicle.id);
  const statuses = serviceStatuses(vehicle, logs);
  const health = vehicleHealthScore(vehicle, logs);
  const consumption = averageConsumption(fuelLogs);
  const series = depreciationSeries(vehicle);
  const canViewAnalytics = entitlements.canViewDepreciationAnalytics;
  const visibleSeries = canViewAnalytics ? series : series.filter((point) => !point.projected);
  const value = estimateValue(vehicle);
  const projected = projectedValueIn12Months(vehicle);
  const retention = valueRetention(vehicle);
  const monthlyCost = monthlyCostOfOwnership(vehicle);
  const hasPrice = hasPurchasePrice(vehicle);
  const distanceSincePurchase = drivenKm(vehicle);
  const spend = monthlyDirectSpend(fuelLogs, logs);
  const trueCost = spend.total + monthlyCost;
  const next = nextServiceForecast(vehicle, logs);
  const pendingTrip = tripsFor(vehicle.id).find((trip) => trip.status === 'pending_confirmation');
  const sorted = [...statuses].sort((a, b) => a.remainingKm - b.remainingKm);
  const latestFuel = [...fuelLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  const latestService = [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

  const exportCsv = () => {
    if (!entitlements.canExportCsv) {
      openUpgrade('csv');
      return;
    }
    const file = downloadVehicleHistoryCsv(vehicle, fuelLogs, logs);
    toast({
      title: 'CSV exported',
      description: `${file} · ${fuelLogs.length + logs.length} records, UTF-8.`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-8">
      {pendingTrip ? <TripConfirmBanner trip={pendingTrip} /> : null}

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116] p-6 md:p-8"
      >
        <div className="grid items-center gap-6 lg:grid-cols-[1.05fr_1fr]">
          <div className="relative">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-[#68707E]">
              <span>{vehicle.year}</span>
              <span className="text-white/20">·</span>
              <span>{vehicle.body_style}</span>
            </p>
            <h1
              translate="no"
              className="mt-3 font-display text-[32px] font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-[44px]"
            >
              {vehicle.make}
              <br />
              <span className="metal-text">{vehicle.model}</span>
            </h1>
            <p className="mt-3 max-w-[42ch] text-[13.5px] leading-[1.65] text-[#949BA8]">
              {vehicle.engine} · {vehicle.paint_finish} · {vehicle.applied_parts.length} tuning part
              {vehicle.applied_parts.length === 1 ? '' : 's'} equipped
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Button
                size="sm"
                variant="primary"
                onClick={onLogFuel}
                className="h-9 px-3 text-[12px] sm:h-10 sm:px-4 sm:text-[13px]"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {t.actions.logFuel}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={onLogService}
                className="h-9 px-3 text-[12px] sm:h-10 sm:px-4 sm:text-[13px]"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {t.actions.logService}
              </Button>

              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((value) => !value)}
                  aria-label="More vehicle actions"
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  className="focus-ring flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.06] bg-white/[0.02] text-[#949BA8] transition-colors hover:bg-white/[0.05] hover:text-porcelain sm:h-10 sm:w-10"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>

                {moreOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-30 mt-2 w-52 rounded-xl border border-white/[0.08] bg-[#0F1116] p-1.5"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        onOpenStudio();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] text-silver transition-colors hover:bg-white/[0.04] hover:text-porcelain"
                    >
                      <CarFront className="h-3.5 w-3.5 text-[#68707E]" />
                      Open garage
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        onUpdateMileage();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] text-silver transition-colors hover:bg-white/[0.04] hover:text-porcelain"
                    >
                      <Gauge className="h-3.5 w-3.5 text-[#68707E]" />
                      Update odometer
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        exportCsv();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[12px] text-silver transition-colors hover:bg-white/[0.04] hover:text-porcelain"
                    >
                      <Download className="h-3.5 w-3.5 text-[#68707E]" />
                      <span className="flex-1">Export CSV</span>
                      {!entitlements.canExportCsv ? (
                        <Lock className="h-3 w-3 text-[#68707E]" />
                      ) : null}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/[0.06] pt-5">
              <div>
                <p className="text-[11px] text-[#68707E]">Next service</p>
                <p className="mt-1.5 text-[12.5px] text-porcelain">
                  {next ? `${next.rule.short} · ${dueLabel(next)}` : 'No schedule'}
                </p>
              </div>
              <span className="hidden h-8 w-px bg-white/[0.06] sm:block" />
              <div>
                <p className="text-[11px] text-[#68707E]">Monthly cost</p>
                <p className="mt-1.5 font-num text-[12.5px] text-porcelain">
                  {hasPrice ? (
                    <>
                      {formatEuro(monthlyCost)}
                      <span className="ml-1 font-sans font-normal text-[#7C8494]"> depreciation</span>
                    </>
                  ) : (
                    <span className="text-[#4B5361]">—</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          <motion.div
            ref={heroCardRef}
            style={{ scale: heroScale, rotateX: heroRotateX, transformPerspective: 1000 }}
            className="relative h-[230px] overflow-hidden rounded-xl border border-white/[0.06] bg-[#08090C] sm:h-[270px]"
          >
            <VehiclePhotoStage
              photoUrl={vehicle.photo_url}
              alt={`${vehicle.make} ${vehicle.model}`}
              vehicleId={vehicle.id}
              onUpload={onOpenStudio}
              compact
              className="h-full rounded-none border-0 bg-transparent"
            />
          </motion.div>
        </div>
      </motion.section>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08 }}
        className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]"
      >
        <div className="grid grid-cols-2 divide-y divide-white/[0.06] md:grid-cols-4 md:divide-x md:divide-y-0">
          {[
            {
              label: 'Odometer',
              value: vehicle.current_mileage,
              suffix: 'km',
              note: `${formatKm(distanceSincePurchase)} since purchase`,
              format: (n: number) => Math.round(n).toLocaleString('en-GB'),
            },
            {
              label: 'Estimated value',
              value: hasPrice ? value : null,
              suffix: null,
              note: hasPrice
                ? `${formatEuro(depreciatedAmount(vehicle))} depreciation`
                : 'Set your purchase price',
              format: (n: number) => formatEuro(n),
            },
            {
              label: 'Health score',
              value: health,
              suffix: '/100',
              note: health >= 85 ? 'All systems optimal' : next ? dueLabel(next) : 'Review schedule',
              format: (n: number) => String(Math.round(n)),
            },
            {
              label: 'Consumption',
              value: consumption,
              suffix: 'L/100',
              note: fuelLogs.length ? `${fuelLogs.length} refuels tracked` : 'Awaiting full tanks',
              format: (n: number) => n.toFixed(1),
            },
          ].map((stat) => (
            <div key={stat.label} className="px-6 py-6">
              <p className="text-[11.5px] text-[#949BA8]">{stat.label}</p>
              <p className="font-num font-num-lg mt-4 text-[27px] text-porcelain sm:text-[32px]">
                {stat.value === null ? (
                  <span className="text-[#4B5361]">—</span>
                ) : (
                  <>
                    <AnimatedNumber value={stat.value} format={stat.format} />
                    {stat.suffix ? (
                      <span className="num-unit ml-1.5" translate="no">
                        {stat.suffix}
                      </span>
                    ) : null}
                  </>
                )}
              </p>
              <p className="mt-3 text-[11.5px] leading-[1.5] text-[#68707E]">{stat.note}</p>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.55 }}
        className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]"
      >
        <AmbientVideo
          src="/media/higgsfield/valuation-obsidian.mp4"
          poster="/media/higgsfield/valuation-obsidian-poster.jpg"
          opacity={0.38}
          scrim="left-bottom"
        />
        <div className="relative grid md:grid-cols-[1.55fr_1fr]">
          <div className="p-6 md:p-8">
            <p className="text-[12px] text-[#949BA8]">Direct spend · {spend.monthLabel}</p>
            <p className="font-num font-num-lg mt-4 text-[32px] text-porcelain">
              <Money value={spend.total} />
              <span className="num-unit ml-2">/ mo</span>
            </p>
            <p className="mt-3 text-[13px] leading-[1.65] text-[#949BA8]">
              Fuel <Money value={spend.fuel} /> · Service <Money value={spend.service} />
            </p>

            {canViewAnalytics ? (
              <div className="mt-7 grid grid-cols-2 gap-5 border-t border-white/[0.06] pt-5">
                <div>
                  <p className="text-[11px] text-[#68707E]">True cost / mo</p>
                  <p className="font-num mt-1.5 text-[17px] text-porcelain">
                    <Money value={trueCost} />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#68707E]">Live value</p>
                  <p className="font-num mt-1.5 text-[17px] text-porcelain">
                    {hasPrice ? formatEuro(value) : '—'}
                  </p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openUpgrade('analytics')}
                className="focus-ring mt-7 flex w-full items-center justify-between gap-4 border-t border-white/[0.06] pt-5 text-left transition-colors hover:text-porcelain"
              >
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-porcelain">
                    True cost incl. depreciation
                  </span>
                  <span className="mt-1 block text-[12px] text-[#68707E]">
                    Pro analytics · recalculated with every trip
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2.5">
                  <span
                    className="select-none font-num text-[15px] text-[#68707E] blur-[5px]"
                    aria-hidden
                  >
                    <Money value={trueCost} />
                  </span>
                  <span className="flex items-center gap-1 text-[11.5px] font-medium text-[#ECEEF2]">
                    Unlock <Lock className="h-2.5 w-2.5" />
                  </span>
                </span>
              </button>
            )}
          </div>

          <div className="border-t border-white/[0.06] p-6 md:border-l md:border-t-0 md:p-8">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[12px] text-[#949BA8]">Resale Passport</p>
              <span className="text-[11px] text-[#68707E]">
                {entitlements.canExportResalePdf ? 'PDF export' : 'Preview'}
              </span>
            </div>
            <p className="mt-4 font-display text-[20px] font-medium leading-[1.1] tracking-[-0.03em] text-porcelain">
              {vehicle.make} {vehicle.model}
            </p>
            <p className="mt-2 text-[13px] leading-[1.65] text-[#949BA8]">
              Photo, mileage timeline and service history in one buyer-ready document.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#68707E]">
              <span>
                <span className="font-num text-porcelain">
                  {formatNumber(vehicle.current_mileage)}
                </span>
                <span className="num-unit ml-1">km</span>
              </span>
              <span className="text-white/20">·</span>
              <span>
                <span className="font-num text-porcelain">
                  {hasPrice ? formatEuro(value) : '—'}
                </span>{' '}
                <span className="text-[#7C8494]">value</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPassportOpen(true)}
              className="focus-ring mt-6 flex w-full items-center justify-between border-t border-white/[0.06] pt-4 text-[12.5px] text-porcelain transition-colors hover:text-white"
            >
              {entitlements.canExportResalePdf ? 'Open the passport' : 'Open watermarked preview'}
              <ArrowUpRight className="h-3.5 w-3.5 text-[#68707E]" />
            </button>
            <p className="mt-3 text-[11.5px] leading-[1.6] text-[#68707E]">
              {entitlements.canExportResalePdf
                ? 'PDF export and Buyer Privacy Mode are unlocked.'
                : 'Watermarked preview. PDF and Buyer Privacy Mode are Pro.'}
            </p>
          </div>
        </div>
      </motion.section>

      <div className="grid gap-8 border-t border-white/[0.06] pt-8 lg:grid-cols-[1.6fr_1fr] lg:gap-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55 }}
        >
          <p className="text-[12px] text-[#949BA8]">Real-time depreciation</p>
          <p className="font-num font-num-lg mt-4 text-[30px] text-porcelain">
            {hasPrice ? formatEuro(value) : '—'}
          </p>
          <p className="mt-3 text-[13px] leading-[1.65] text-[#949BA8]">
            {!hasPrice
              ? 'Add the price you paid to model value, depreciation and monthly cost.'
              : distanceSincePurchase === 0
                ? `Baseline · 0 km since purchase · value held at ${formatEuro(vehicle.purchase_price)}`
                : `${canViewAnalytics ? `Projected ${formatEuro(projected)} in 12 months` : '12-month forecast · Pro'}{' '}
                  · {retention}% of purchase price retained · {formatEuro(depreciatedAmount(vehicle))}{' '}
                  since purchase`}
          </p>
          <div className="mt-5">
            {hasPrice ? (
              <AreaChart data={visibleSeries} height={168} formatValue={formatEuro} />
            ) : (
              <div className="rounded-2xl border border-dashed border-white/12 bg-black/20 px-5 py-6">
                <p className="text-[12.5px] font-medium text-porcelain">No purchase price set</p>
                <p className="mt-1.5 text-[12px] leading-[1.6] text-[#68707E]">
                  Value, depreciation and monthly cost stay blank until you tell Infricar what you
                  paid for this car.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-4"
                  onClick={onSetPurchasePrice}
                >
                  Set purchase price
                </Button>
              </div>
            )}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-4">
            {[
              { label: 'Purchase', value: hasPrice ? formatEuro(vehicle.purchase_price) : '—' },
              { label: 'Now', value: hasPrice ? formatEuro(value) : '—' },
              {
                label: '12 mo',
                value: hasPrice ? (canViewAnalytics ? formatEuro(projected) : 'Pro') : '—',
              },
            ].map((cell) => (
              <div key={cell.label}>
                <p className="text-[11px] text-[#68707E]">{cell.label}</p>
                <p className="font-num mt-1.5 text-[13px] text-porcelain">{cell.value}</p>
              </div>
            ))}
          </div>
          {!canViewAnalytics ? (
            <button
              type="button"
              onClick={() => openUpgrade('analytics')}
              className="mt-5 flex w-full items-center justify-between border-t border-white/[0.06] pt-4 text-left text-[12px] text-[#949BA8] transition-colors hover:text-porcelain"
            >
              Unlock the full depreciation curve
              <ArrowUpRight className="h-3.5 w-3.5 text-[#68707E]" />
            </button>
          ) : null}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="lg:border-l lg:border-white/[0.06] lg:pl-10"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12px] text-[#949BA8]">Service health</p>
            <span className="text-[11px] text-[#68707E]">
              {health >= 85 ? 'Optimal' : health >= 60 ? 'Attention' : 'Critical'}
            </span>
          </div>
          <p className="mt-4 flex items-baseline gap-1.5">
            <span className="font-num font-num-lg text-[30px] text-porcelain">{health}</span>
            <span className="num-unit">/ 100</span>
          </p>
          <div className="mt-4">
            <Progress
              value={health}
              tone={health >= 85 ? 'emerald' : health >= 60 ? 'amber' : 'crimson'}
              label="Vehicle health"
            />
          </div>
          <div className="mt-5 divide-y divide-white/[0.05]">
            {sorted.slice(0, 4).map((status) => (
              <StatusRow key={status.rule.type} status={status} />
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenMaintenance}
            className="focus-ring mt-5 flex w-full items-center justify-between border-t border-white/[0.06] pt-4 text-[12px] text-[#949BA8] transition-colors hover:text-porcelain"
          >
            Full maintenance schedule
            <ArrowUpRight className="h-3.5 w-3.5 text-[#68707E]" />
          </button>
        </motion.div>
      </div>

      <section className="border-t border-white/[0.06] pt-6">
        <p className="text-[12px] text-[#949BA8]">Recent activity</p>
        <div className="mt-3 divide-y divide-white/[0.05]">
          {latestFuel ? (
            <div className="flex items-center gap-3 py-4">
              <Fuel className="h-3.5 w-3.5 shrink-0 text-[#68707E]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] text-porcelain">
                  <span className="font-num">{latestFuel.liters.toFixed(1)} L</span> ·{' '}
                  {latestFuel.station_name}
                </p>
                <p className="font-num text-[11.5px] text-[#68707E]">{formatDate(latestFuel.date)}</p>
              </div>
              <span className="font-num text-[12.5px] text-[#949BA8]">
                {formatEuro(latestFuel.total_cost)}
              </span>
            </div>
          ) : null}
          {latestService ? (
            <div className="flex items-center gap-3 py-4">
              <Wrench className="h-3.5 w-3.5 shrink-0 text-[#68707E]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] text-porcelain">{latestService.service_type}</p>
                <p className="font-num text-[11.5px] text-[#68707E]">
                  {formatDate(latestService.date)} · {formatKm(latestService.mileage_at_service)}
                </p>
              </div>
              <span className="font-num text-[12.5px] text-[#949BA8]">{formatEuro(latestService.cost)}</span>
            </div>
          ) : null}
          {!latestFuel && !latestService ? (
            <p className="py-8 text-center text-[12.5px] text-[#68707E]">
              Log a refuel or a service to start the timeline.
            </p>
          ) : null}
        </div>
      </section>

      {passportOpen ? (
        <Suspense fallback={null}>
          <ResalePassportDialog
            vehicle={vehicle}
            open={passportOpen}
            onOpenChange={setPassportOpen}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
