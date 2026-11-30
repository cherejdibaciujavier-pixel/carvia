import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  FileText,
  Gauge,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { AreaChart } from '@/components/charts/AreaChart';
import { PricingSection } from '@/components/landing/PricingSection';
import { FuelTrendChart } from '@/components/charts/FuelTrendChart';
import { VideoBackdrop } from '@/components/effects/VideoBackdrop';
import { SeamlessLoopVideo } from '@/components/effects/SeamlessLoopVideo';
import { GarageRevealStage } from '@/components/garage/GarageRevealStage';
import { VehiclePhotoStage } from '@/components/garage/VehiclePhotoStage';
import { buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { TUNING_PARTS, VEHICLE_CATALOG } from '@/lib/catalog';
import { demoGarage } from '@/lib/demo-seed';
import { depreciationSeries, estimateValue, projectedValueIn12Months, valueRetention } from '@/lib/depreciation';
import { averageConsumption, consumptionSeries } from '@/lib/fuel';
import { useVehiclePhoto } from '@/lib/demoPhotoStore';
import { openCookiePreferences } from '@/lib/consent';
import { replayIntro } from '@/lib/introSplash';
import { dueLabel, serviceStatuses, vehicleHealthScore } from '@/lib/maintenance';
import type { PaintFinish, Vehicle } from '@/lib/types';
import { cn, formatEuro } from '@/lib/utils';

const CHAPTERS = [
  {
    index: '01',
    title: 'Predictive maintenance',
    copy: 'Oil, filters, brakes, timing and inspections stay on schedule. Infricar counts down by distance and date, so you know what is coming before it becomes urgent.',
  },
  {
    index: '02',
    title: 'Real-time depreciation',
    copy: 'See what your car is worth today and how that value may change over the next year. Every confirmed trip keeps the estimate up to date.',
  },
  {
    index: '03',
    title: 'Automatic trips',
    copy: 'Turn on trip detection and Infricar notices when you drive, measures the distance and asks before adding it to your odometer.',
  },
  {
    index: '04',
    title: 'Garage reveal',
    copy: 'Add one photo of your car. We place it in a clean studio scene behind a rising garage door, with the details you care about alongside.',
  },
];

function PillarMedia({ src, poster }: { src: string; poster: string }) {
  return (
    <div aria-hidden className="pointer-events-none relative h-44 overflow-hidden bg-[#08090C]">
      <SeamlessLoopVideo
        src={src}
        poster={poster}
        rate={0.85}
        preload="metadata"
        className="absolute inset-0 opacity-[0.55]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,5,7,0.5)_0%,rgba(5,5,7,0.08)_55%,rgba(5,5,7,0.36)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(5,5,7,0.08)_50%,#050507_100%)]" />
    </div>
  );
}

function buildShowcase(
  catalogId: string,
  paint: string,
  finish: PaintFinish,
  partIds: string[],
): Vehicle {
  const entry = VEHICLE_CATALOG.find((row) => row.id === catalogId) ?? VEHICLE_CATALOG[0];
  const photoUrl =
    entry.model === 'Leon'
      ? '/media/demo/seat-leon.jpg'
      : '/media/demo/audi-a3-sedan.jpg';
  return {
    id: `showcase-${entry.id}`,
    user_id: 'showcase',
    make: entry.make,
    model: entry.model,
    year: Math.min(entry.year_end, 2023),
    engine: entry.engine,
    body_style: entry.body_style,
    current_mileage: 48_000,
    purchase_price: 39_900,
    purchase_mileage: 12_000,
    current_estimated_value: 31_400,
    depreciation_rate_per_km: entry.base_depreciation_rate_per_km,
    paint_color: paint,
    paint_finish: finish,
    photo_url: photoUrl,
    applied_parts: partIds.flatMap((id) => {
      const part = TUNING_PARTS.find((row) => row.id === id);
      if (!part) return [];
      return [
        {
          part_id: part.id,
          category: part.category,
          name: part.name,
          price: part.price,
          mesh_3d_identifier: part.mesh_3d_identifier,
          installed_at: '2026-01-01',
        },
      ];
    }),
    created_at: '2025-01-01',
  };
}

function Chapter({
  progress,
  start,
  end,
  chapter,
}: {
  progress: MotionValue<number>;
  start: number;
  end: number;
  chapter: (typeof CHAPTERS)[number];
}) {
  const opacity = useTransform(progress, [start, start + 0.05, end - 0.06, end], [0, 1, 1, 0]);
  const y = useTransform(progress, [start, start + 0.05, end - 0.06, end], [28, 0, 0, -28]);
  const scale = useTransform(progress, [start, start + 0.05, end - 0.06, end], [0.97, 1, 1, 0.98]);

  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-24 sm:bottom-28 lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-1/2 lg:w-[360px] lg:-translate-y-1/2">
      <motion.div style={{ opacity, y, scale }}>
        <div className="relative max-w-[340px] bg-[linear-gradient(90deg,rgba(5,5,7,0.92)_0%,rgba(5,5,7,0.74)_62%,transparent_100%)] py-6 pl-5 pr-10">
          <p className="font-num text-[11px] text-[#68707E]">{chapter.index} / 04</p>
          <h3 className="mt-3 font-display text-xl font-medium leading-[1.1] tracking-[-0.03em] text-porcelain">
            {chapter.title}
          </h3>
          <p className="mt-3 text-[13.5px] leading-[1.65] text-[#949BA8]">{chapter.copy}</p>
        </div>
      </motion.div>
    </div>
  );
}

export function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const [showcaseIndex, setShowcaseIndex] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showcases = useMemo(
    () => [
      {
        label: 'Audi A3',
        vehicle: buildShowcase('cat-a3-8y-20tdi', '#0C0D10', 'Gloss Metallic', [
          'part-oz-ultraleggera-a3',
          'part-duckspoiler-a3',
          'part-kw-v3-a3',
        ]),
      },
      {
        label: 'SEAT Leon',
        vehicle: buildShowcase('cat-leon-kl-15tsi', '#8E1722', 'Deep Pearl', [
          'part-seat-fr-leon',
          'part-leon-cupra-exhaust',
        ]),
      },

    ],
    [],
  );

  const showcase = showcases[showcaseIndex].vehicle;

  const demo = useMemo(() => demoGarage(), []);
  const audi = demo.vehicles[0];
  // A photo uploaded in /demo also shows up here, without a reload.
  const audiPhoto = useVehiclePhoto(audi.id, audi.photo_url);
  const audiLogs = demo.maintenance.filter((log) => log.vehicle_id === audi.id);
  const audiFuel = demo.fuel.filter((log) => log.vehicle_id === audi.id);
  const valueSeries = useMemo(() => depreciationSeries(audi), [audi]);
  const fuelSeries = useMemo(() => consumptionSeries(audiFuel), [audiFuel]);
  const statuses = useMemo(() => serviceStatuses(audi, audiLogs), [audi, audiLogs]);
  const health = vehicleHealthScore(audi, audiLogs);
  const audioValue = estimateValue(audi);
  const consumption = averageConsumption(audiFuel);

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroScale = useTransform(heroProgress, [0, 1], [1, 1.14]);
  const heroY = useTransform(heroProgress, [0, 1], [0, 90]);
  const heroContentY = useTransform(heroProgress, [0, 1], [0, -70]);
  const heroOpacity = useTransform(heroProgress, [0, 0.85], [1, 0]);
  const heroVignetteOpacity = useTransform(heroProgress, [0, 0.5, 1], [0.12, 0.42, 0.82]);
  const heroVignetteScale = useTransform(heroProgress, [0, 1], [1, 1.22]);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end end'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 28, restDelta: 0.001 });
  const carScale = useTransform(smooth, [0, 0.5, 1], [0.94, 1.04, 0.98]);
  const carRotateX = useTransform(smooth, [0, 1], [10, -5]);
  const carY = useTransform(smooth, [0, 1], [30, -20]);

  return (
    <div className="relative">
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-[100] border-b bg-[#050507]/75 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-colors duration-300',
          scrolled ? 'border-white/[0.06]' : 'border-transparent',
        )}
      >
        <div className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 sm:h-20 md:px-8">
          <Link
            to="/"
            className="focus-ring shrink-0 rounded-md font-display text-[16px] font-medium tracking-[0.18em] text-[#ECEEF2]"
            aria-label="Infricar home"
            translate="no"
          >
            INFRICAR
          </Link>

          <nav
            className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-8 lg:flex"
            aria-label="Landing sections"
          >
            {[
              { label: 'Features', href: '#intelligence' },
              { label: 'Garage', href: '#garage' },
              { label: 'Pricing', href: '#pricing' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-[12.5px] text-[#949BA8] transition-colors hover:text-[#ECEEF2]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 sm:gap-5">
            <LanguageSwitcher />
            <Link
              to="/demo"
              className="focus-ring hidden text-[12.5px] text-[#949BA8] transition-colors hover:text-[#ECEEF2] sm:inline"
            >
              Live demo
            </Link>
            <Link
              to="/auth?mode=signup"
              className="focus-ring inline-flex h-9 items-center rounded-full bg-[#ECEEF2] px-4 text-[12px] font-medium text-[#050507] transition-colors hover:bg-white"
            >
              Start free
            </Link>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------- Hero */}
      <section ref={heroRef} className="relative min-h-[100dvh] overflow-hidden">
        <motion.div className="absolute inset-0" style={{ scale: heroScale, y: heroY }}>
          <VideoBackdrop
            src="/media/higgsfield/hero-showroom.mp4"
            poster="/media/higgsfield/hero-showroom-poster.jpg"
            dim={0.22}
          />
        </motion.div>
        {/* Vignette parallax: the frame closes in as the hero scrolls away. */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_18%,rgba(5,5,7,0.55)_60%,#050507_100%)]"
          style={{ opacity: heroVignetteOpacity, scale: heroVignetteScale }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,rgba(5,5,7,0.9)_0%,rgba(5,5,7,0.68)_38%,rgba(5,5,7,0.22)_66%,transparent_82%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#050507_0%,transparent_22%,transparent_78%,#050507_100%)]" />

        <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col justify-center px-4 pb-20 pt-32 sm:px-6">
          <motion.div style={{ y: heroContentY, opacity: heroOpacity }}>
            <h1 className="max-w-3xl font-display text-[46px] font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-7xl lg:text-[88px]">
              Every kilometre.
              <br />
              <span className="metal-text">Understood.</span>
            </h1>

            <p className="body-copy mt-6">
              Keep your car&apos;s value, service dates, fuel costs and documents in one simple place.
              No spreadsheets. No glovebox full of receipts.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/demo" className={cn(buttonVariants({ size: 'lg' }), 'group')}>
                Explore the live demo
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/auth?mode=signup"
                className={cn(buttonVariants({ size: 'lg', variant: 'secondary' }))}
              >
                Create a free account
              </Link>
            </div>

            <p className="mt-8 max-w-[48ch] text-[12.5px] leading-[1.7] text-[#68707E]">
              No hardware needed. Your car, your photo, private by default.
            </p>
          </motion.div>
        </div>

        <div className="absolute inset-x-0 bottom-6 flex justify-center">
          <a
            href="#showroom"
            className="flex flex-col items-center gap-1 text-[11.5px] text-[#68707E] transition-colors hover:text-[#ECEEF2]"
          >
            Scroll
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </a>
        </div>
      </section>

      {/* ------------------------------------------------- Pinned cinema stage */}
      <section id="showroom" ref={stageRef} className="relative" style={{ height: '400vh' }}>
        <div className="sticky top-0 h-[100dvh] overflow-hidden">
          {/* No video, no card: the stage floats directly on the obsidian canvas. */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_44%,rgba(236,238,242,0.035),rgba(5,5,7,0.72)_44%,#050507_80%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#050507_0%,transparent_22%,transparent_78%,#050507_100%)]" />

          <div className="relative mx-auto flex h-full w-full max-w-6xl flex-col px-4 pt-24 sm:px-6 sm:pt-28">
            <div>
              <h2 className="max-w-lg font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-4xl">
                Everything that matters,
                <span className="text-[#68707E]"> in one clear view.</span>
              </h2>
            </div>

            <div className="mt-6 flex flex-wrap gap-6 border-b border-white/[0.06]" role="tablist" aria-label="Showcase vehicle">
              {showcases.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  role="tab"
                  aria-selected={index === showcaseIndex}
                  onClick={() => setShowcaseIndex(index)}
                  className={cn(
                    'focus-ring -mb-px border-b pb-2 text-[12px] transition-colors',
                    index === showcaseIndex
                      ? 'border-[#ECEEF2] text-[#ECEEF2]'
                      : 'border-transparent text-[#68707E] hover:text-[#949BA8]',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <motion.div
              style={{ scale: carScale, rotateX: carRotateX, y: carY, transformPerspective: 1200 }}
              className="relative mt-1 min-h-0 w-full flex-1 sm:-mx-6 lg:mt-0"
            >
              <VehiclePhotoStage
                photoUrl={showcase.photo_url}
                alt={`${showcase.make} ${showcase.model}`}
                compact
                bare
                className="h-full w-full"
              />
            </motion.div>

            <div className="flex items-center justify-between gap-4 pb-8 pt-1 text-[11.5px] text-[#68707E] sm:pb-10 lg:pr-[360px]">
              <span>Your car photo · {showcase.make} {showcase.model}</span>
              <span className="hidden sm:inline">Keep scrolling</span>
            </div>
          </div>

          {CHAPTERS.map((chapter, index) => {
            const start = 0.03 + index * 0.235;
            return (
              <Chapter
                key={chapter.index}
                chapter={chapter}
                progress={smooth}
                start={start}
                end={start + 0.235}
              />
            );
          })}
        </div>
      </section>

      {/* ---------------------------------------------- Garage door reveal */}
      <section id="garage" className="relative h-[82vh] w-full overflow-hidden md:h-[88vh]">
        <GarageRevealStage
          vehicle={audi}
          photoUrl={audiPhoto}
          health={health}
          estimatedValue={audioValue}
        />
      </section>

      {/* ------------------------------------------------- Ownership pillars */}
      <section id="intelligence" className="relative mx-auto w-full max-w-6xl px-4 py-24 sm:px-6 md:py-32">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl"
        >
          <h2 className="font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-5xl">
            Know what your car is worth
            <span className="metal-text"> and what it needs next.</span>
          </h2>
          <p className="body-copy mt-5">
            Track resale value, upcoming service dates, and important documents in one calm view,
            without messy spreadsheets or lost glovebox receipts.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-3 lg:gap-0 lg:divide-x lg:divide-white/[0.06]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55 }}
            className="h-full lg:pr-8"
          >
            <PillarMedia
              src="/media/higgsfield/valuation-obsidian.mp4"
              poster="/media/higgsfield/valuation-obsidian-poster.jpg"
            />
            <div className="flex h-[calc(100%-11rem)] flex-col pt-6">
              <h3 className="font-display text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-porcelain">
                Real-time valuation
              </h3>
              <p className="mt-3 text-[14.5px] leading-[1.65] text-[#949BA8]">
                See what your car is worth today and how its value may move over the next year.
              </p>
              <p className="mt-6 font-num font-num-lg text-[32px] text-porcelain">
                {formatEuro(audioValue)}
              </p>
              <p className="mt-2 text-[11.5px] text-[#68707E]">
                {valueRetention(audi)}% retained. 24-month projection.
              </p>
              <div className="mt-6 flex-1">
                <AreaChart data={valueSeries} height={150} formatValue={formatEuro} />
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
                <span className="text-[11.5px] text-[#68707E]">12-month outlook</span>
                <span className="font-num text-[12.5px] text-porcelain">
                  {formatEuro(projectedValueIn12Months(audi))}
                </span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, delay: 0.06 }}
            className="h-full lg:px-8"
          >
            <PillarMedia
              src="/media/higgsfield/service-precision.mp4"
              poster="/media/higgsfield/service-precision-poster.jpg"
            />
            <div className="flex h-[calc(100%-11rem)] flex-col pt-6">
              <h3 className="font-display text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-porcelain">
                Service and maintenance
              </h3>
              <p className="mt-3 text-[14.5px] leading-[1.65] text-[#949BA8]">
                Know what is due and when, before a warning light makes the decision for you.
              </p>
              <div className="mt-6 flex items-end justify-between border-t border-white/[0.06] pt-5">
                <p className="font-num font-num-lg text-[30px] text-porcelain">
                  {health}
                  <span className="num-unit ml-1">/ 100</span>
                </p>
                <p className="max-w-[150px] text-right text-[11.5px] leading-[1.5] text-[#68707E]">
                  {health >= 80 ? 'Everything looks good' : 'A few things need attention'}
                </p>
              </div>
              <div className="mt-5 flex-1 space-y-4">
                {statuses.slice(0, 4).map((status) => (
                  <div key={status.rule.type}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-[13px] text-porcelain">{status.rule.short}</span>
                      <span className="font-num text-[11.5px] text-[#68707E]">{dueLabel(status)}</span>
                    </div>
                    <Progress
                      value={status.health}
                      tone={status.state === 'overdue' ? 'crimson' : status.state === 'due-soon' ? 'amber' : 'emerald'}
                      className="mt-2"
                    />
                  </div>
                ))}
              </div>
              <Link
                to="/demo?tab=maintenance"
                className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-[12.5px] text-[#949BA8] transition-colors hover:text-[#ECEEF2]"
              >
                See the full schedule
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="h-full lg:pl-8"
          >
            <PillarMedia
              src="/media/higgsfield/vault-glass.mp4"
              poster="/media/higgsfield/vault-glass-poster.jpg"
            />
            <div className="flex h-[calc(100%-11rem)] flex-col pt-6">
              <h3 className="font-display text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-porcelain">
                Document vault
              </h3>
              <p className="mt-3 text-[14.5px] leading-[1.65] text-[#949BA8]">
                Insurance, inspection and receipts. Filed, dated and easy to find when you need them.
              </p>
              <ul className="mt-6 flex-1 divide-y divide-white/[0.06]">
                {[
                  { icon: ShieldCheck, label: 'Insurance', meta: 'Renews 14 Sep 2026' },
                  { icon: FileText, label: 'Inspection / ITP', meta: 'Valid until 17 Oct 2026' },
                  { icon: FileText, label: 'Receipts and invoices', meta: 'Service history attached' },
                ].map((doc) => (
                  <li key={doc.label} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                    <doc.icon className="h-4 w-4 shrink-0 text-[#68707E]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-porcelain">{doc.label}</p>
                      <p className="mt-0.5 text-[11.5px] text-[#68707E]">{doc.meta}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4">
                <span className="text-[11.5px] text-[#68707E]">Stored in one place</span>
                <span className="font-num text-[12.5px] text-porcelain">3 files</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* --------------------------------------------------------- Studio band */}
      <section id="garage-atelier" className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/media/higgsfield/tuning-studio-poster.jpg"
            alt=""
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/85 to-obsidian/40" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#050507_0%,transparent_22%,transparent_78%,#050507_100%)]" />
        </div>
        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-24 sm:px-6 md:py-32 lg:grid-cols-2 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-5xl">
              Your car.
              <span className="metal-text"> Looking its best.</span>
            </h2>
            <p className="body-copy mt-5">
              Upload one real photo and we will place it in a clean studio scene. Change cars and the
              photo updates instantly. Scroll to watch the garage door rise, or open the Garage tab
              for a quick reveal.
            </p>
            <Link to="/demo?tab=garage" className={cn(buttonVariants({ size: 'lg' }), 'mt-8 group')}>
              Open the demo garage
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative"
          >
            <div className="border-t border-white/[0.06] pt-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11.5px] text-[#68707E]">Your build</p>
                  <p className="mt-2 font-display text-xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain">
                    {showcase.make} {showcase.model}
                  </p>
                  <p className="mt-1 text-[12px] text-[#949BA8]">
                    {showcase.year} · {showcase.body_style} · {showcase.paint_finish}
                  </p>
                </div>
              </div>

              <div className="mt-6 divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {TUNING_PARTS.filter(
                  (part) =>
                    part.compatible_make === showcase.make &&
                    (part.compatible_model === showcase.model || part.compatible_model === 'All'),
                )
                  .slice(0, 3)
                  .map((part) => (
                    <div key={part.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="min-w-0">
                        <p className="text-[12.5px] text-porcelain">{part.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#68707E]">{part.category}</p>
                      </div>
                      <p className="font-num shrink-0 text-[11.5px] text-[#949BA8]">
                        {formatEuro(part.price)}
                      </p>
                    </div>
                  ))}
              </div>

              <div className="mt-5 flex items-center justify-between">
                <span className="text-[11.5px] text-[#68707E]">Total</span>
                <span className="font-num text-sm text-porcelain">
                  {formatEuro(showcase.applied_parts.reduce((sum, part) => sum + part.price, 0))}
                </span>
              </div>
              <p className="mt-4 text-[11.5px] leading-[1.65] text-[#68707E]">
                We only show parts that fit your make, model and year. Some links may earn us a
                commission.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------ Telemetry band */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <VideoBackdrop
            src="/media/higgsfield/telemetry-drive.mp4"
            poster="/media/higgsfield/telemetry-drive-poster.jpg"
            dim={0.45}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_45%,rgba(5,5,7,0.32),rgba(5,5,7,0.88)_62%,#050507_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-l from-obsidian via-obsidian/85 to-obsidian/45" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,#050507_0%,transparent_22%,transparent_78%,#050507_100%)]" />
        </div>
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-24 sm:px-6 md:py-32 lg:grid-cols-2 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6 }}
            className="order-2 lg:order-1"
          >
            <div className="border-t border-white/[0.06] pt-6">
              <p className="text-[12px] text-[#949BA8]">Fuel and trips</p>
              <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-5">
                {[
                  { label: 'L/100 km', value: consumption.toFixed(1) },
                  { label: 'Avg €/L', value: fuelSeries[0]?.pricePerLiter.toFixed(3) ?? '1.799' },
                  { label: 'Full tanks', value: String(fuelSeries.length) },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-[11.5px] text-[#68707E]">{item.label}</p>
                    <p className="font-num mt-2 text-[16px] text-porcelain">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <FuelTrendChart points={fuelSeries} height={150} />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="order-1 lg:order-2"
          >
            <h2 className="font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-5xl">
              Your drives,
              <span className="metal-text"> logged for you.</span>
            </h2>
            <p className="body-copy mt-5">
              Infricar can notice when you start driving and measure the distance for you. When you
              stop, it asks once before adding the trip to your odometer.
            </p>
            <ul className="mt-7 space-y-3.5 text-[13px] leading-[1.65] text-[#9CA3B0]">
              {[
                'Detects drives, not walks',
                'Finds nearby fuel stations within 80 metres',
                'Updates mileage and value in one tap',
                'Your location stays on your device',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#68707E]" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Pricing */}
      <PricingSection />

      {/* ----------------------------------------------------------- Final CTA */}
      <section className="relative isolate overflow-hidden bg-[#050507] py-28 md:py-36">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <SeamlessLoopVideo
            src="/media/higgsfield/tunnel-horizon.mp4"
            poster="/media/higgsfield/tunnel-horizon-poster.jpg"
            rate={0.85}
            preload="metadata"
            className="absolute inset-0 opacity-[0.52]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#050507_0%,rgba(5,5,7,0.36)_24%,rgba(5,5,7,0.42)_56%,#050507_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,5,7,0.58)_0%,rgba(5,5,7,0.28)_48%,rgba(5,5,7,0.72)_100%)]" />
        </div>
        <div className="relative mx-auto w-full max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-5xl">
            Take the guesswork out of owning your car.
          </h2>
          <p className="body-copy mx-auto mt-5 max-w-[50ch]">
            Start free with your real car photo, instant receipt scanning, and service reminders.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/auth?mode=signup" className={cn(buttonVariants({ size: 'lg' }))}>
              Create free account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/demo"
              className={cn(buttonVariants({ size: 'lg', variant: 'secondary' }))}
            >
              Explore live demo
            </Link>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- Footer */}
      <footer className="relative">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xs">
              <Logo />
              <p className="mt-4 text-[13px] leading-[1.65] text-[#9CA3B0]">
                A simple way to keep your car&apos;s value, service history and documents in one place.
                Made for your phone, with your data kept private.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <Link to="/demo" className={cn(buttonVariants({ size: 'sm' }))}>
                  Launch demo
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-10 text-[12px] sm:grid-cols-3">
              <div>
                <p className="mb-3 text-[11.5px] font-medium text-[#949BA8]">Product</p>
                <div className="space-y-2.5 text-[#68707E]">
                  <a href="#showroom" className="block hover:text-porcelain">Showroom</a>
                  <a href="#intelligence" className="block hover:text-porcelain">Features</a>
                  <a href="#garage" className="block hover:text-porcelain">Garage reveal</a>
                  <a href="#pricing" className="block hover:text-porcelain">Pricing</a>
                </div>
              </div>
              <div>
                <p className="mb-3 text-[11.5px] font-medium text-[#949BA8]">Legal</p>
                <div className="space-y-2.5 text-[#68707E]">
                  <Link to="/legal-notice" className="block hover:text-porcelain">Legal notice</Link>
                  <Link to="/terms" className="block hover:text-porcelain">Terms</Link>
                  <Link to="/privacy" className="block hover:text-porcelain">Privacy</Link>
                  <Link to="/cookies" className="block hover:text-porcelain">Cookies</Link>
                  <Link
                    to="/withdraw"
                    className="block font-medium text-silver hover:text-porcelain"
                  >
                    Withdraw from contract here
                  </Link>
                  <button
                    type="button"
                    onClick={openCookiePreferences}
                    className="focus-ring block text-left hover:text-porcelain"
                  >
                    Cookie preferences
                  </button>
                </div>
              </div>
              <div>
                <p className="mb-3 text-[11.5px] font-medium text-[#949BA8]">Access</p>
                <div className="space-y-2.5 text-[#68707E]">
                  <Link to="/auth" className="block hover:text-porcelain">Sign in</Link>
                  <Link to="/auth?mode=signup" className="block hover:text-porcelain">Create account</Link>
                  <Link to="/demo" className="block hover:text-porcelain">Live demo</Link>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-[11.5px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Infricar. Built for the car you actually drive.</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <button
                type="button"
                onClick={replayIntro}
                className="focus-ring inline-flex items-center gap-1.5 text-[#68707E] transition-colors hover:text-[#ECEEF2]"
              >
                <RotateCcw className="h-3 w-3" />
                Replay intro
              </button>
              <p className="flex items-center gap-1.5">
                <Gauge className="h-3 w-3" />
                Reference data is illustrative, not an appraisal.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
