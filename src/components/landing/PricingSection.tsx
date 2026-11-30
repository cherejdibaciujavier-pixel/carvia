import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SeamlessLoopVideo } from '@/components/effects/SeamlessLoopVideo';
import { buttonVariants } from '@/components/ui/button';
import { Money } from '@/components/ui/money';
import { PRO_PRICING } from '@/lib/entitlements';
import { COMPARISON_GROUPS, FREE_FEATURES, PRO_FEATURES } from '@/lib/plans';
import { cn } from '@/lib/utils';

type Billing = 'annual' | 'monthly';

function PlanValue({ value, pro }: { value: string; pro?: boolean }) {
  if (value === 'Included') {
    return (
      <span className="flex items-center gap-1.5">
        <Check className="h-3 w-3 shrink-0 text-[#68707E]" />
        <span className={pro ? 'text-[#ECEEF2]' : 'text-[#949BA8]'}>Included</span>
      </span>
    );
  }
  if (value === 'N/A') {
    return <span className="text-[#68707E]">-</span>;
  }
  return <span className={pro ? 'text-[#ECEEF2]' : 'text-[#949BA8]'}>{value}</span>;
}

export function PricingSection() {
  const [billing, setBilling] = useState<Billing>('annual');
  const annual = billing === 'annual';
  const proMonthly = annual ? PRO_PRICING.annualMonthly : PRO_PRICING.monthly;

  return (
    <section id="pricing" className="relative mx-auto w-full max-w-6xl px-5 py-24 sm:px-6 md:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-5xl">
          Free for the car you drive.
          <span className="metal-text"> Pro for the garage you keep.</span>
        </h2>
        <p className="body-copy mx-auto mt-5 text-center">
          Scan receipts and documents for free, forever. Pro adds the full document vault, a
          buyer-ready resale passport and the numbers that protect your car&apos;s value.
        </p>
      </div>

      <div className="mt-10 flex justify-center">
        <div
          className="flex items-center gap-1 rounded-full border border-white/[0.06] p-1"
          role="group"
          aria-label="Billing interval"
        >
          <button
            type="button"
            aria-pressed={!annual}
            onClick={() => setBilling('monthly')}
            className={cn(
              'focus-ring rounded-full px-4 py-2 text-[12px] font-medium transition-colors',
              !annual ? 'bg-white/[0.07] text-[#ECEEF2]' : 'text-[#68707E] hover:text-[#949BA8]',
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={annual}
            onClick={() => setBilling('annual')}
            className={cn(
              'focus-ring flex items-center gap-2 rounded-full px-3 py-2 text-[12px] font-medium transition-colors sm:px-4',
              annual ? 'bg-white/[0.07] text-[#ECEEF2]' : 'text-[#68707E] hover:text-[#949BA8]',
            )}
          >
            Annual
            <span className="text-[10.5px] font-normal text-[#68707E]">Save 35%</span>
          </button>
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-4xl items-stretch gap-4 md:gap-5 lg:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-white/[0.06] bg-[#0F1116] p-7 md:p-8">
          <p className="text-[12px] text-[#949BA8]">Free</p>
          <div className="mt-5">
            <p className="font-num font-num-lg text-4xl text-porcelain">
              €0
              <span className="num-unit ml-2">/ forever</span>
            </p>
            <p className="mt-3 text-[11.5px] text-[#68707E]">No card. No trial timer.</p>
          </div>

          <ul className="mt-7 flex-1 space-y-3.5">
            {FREE_FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-[13px] leading-[1.65] text-[#949BA8]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#68707E]" />
                {feature}
              </li>
            ))}
          </ul>

          <Link
            to="/auth?mode=signup"
            className={cn(buttonVariants({ variant: 'secondary' }), 'mt-6 w-full')}
          >
            Start free
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0F1116] p-7 md:p-8">
          <SeamlessLoopVideo
            src="/media/higgsfield/carbon-card.mp4"
            poster="/media/higgsfield/carbon-card-poster.jpg"
            rate={0.85}
            preload="metadata"
            className="pointer-events-none absolute inset-0 opacity-[0.42]"
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(15,17,22,0.94)_0%,rgba(15,17,22,0.78)_42%,rgba(15,17,22,0.18)_82%,transparent_100%),linear-gradient(0deg,rgba(8,9,12,0.9)_0%,transparent_62%)]" />

          <div className="relative flex flex-1 flex-col">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] text-[#949BA8]">Pro</p>
              <span className="text-[10.5px] text-[#68707E]">Most popular</span>
            </div>

            <div className="mt-5" aria-live="polite">
              <p className="font-num font-num-lg text-4xl text-porcelain">
                <Money value={proMonthly} />
                <span className="num-unit ml-2">/ mo</span>
              </p>
              <p className="mt-3 font-num text-[11px] text-[#949BA8]">
                {annual ? 'Billed €39 yearly, VAT included' : 'Cancel anytime, VAT included'}
              </p>
              <p className="mt-3 min-h-[40px] max-w-[300px] text-[12.5px] leading-[1.6] text-[#949BA8]">
                {annual
                  ? 'Less than one car wash a month. Pays for itself the day you sell your car.'
                  : 'Full Pro access, billed month to month. Cancel anytime.'}
              </p>
            </div>

            <ul className="mt-5 flex-1 space-y-3.5">
              <li className="flex items-start gap-2.5 text-[13px] font-medium leading-[1.65] text-[#ECEEF2]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#949BA8]" />
                Unlimited cars
              </li>
              <li className="flex items-start gap-2.5 text-[11.5px] text-[#68707E]">
                <span className="mt-[8px] h-px w-3 shrink-0 bg-white/20" />
                Everything in Free, plus:
              </li>
              {PRO_FEATURES.slice(1).map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-[13px] leading-[1.65] text-[#ECEEF2]">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#949BA8]" />
                  {feature}
                </li>
              ))}
            </ul>

            <Link
              to="/auth?mode=signup&plan=pro"
              className={cn(buttonVariants({ variant: 'premium' }), 'mt-6 w-full')}
            >
              Get Infricar Pro
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <p className="mt-3 text-center text-[11.5px] text-[#68707E]">
              Secure checkout. Cancel anytime.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-20 md:mt-24">
        <div className="flex flex-col gap-2 px-1 sm:flex-row sm:items-end sm:justify-between">
          <h3 className="font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-3xl">
            What you get with Free and Pro.
          </h3>
          <p className="text-[11.5px] text-[#68707E]">EUR. VAT included. Cancel anytime.</p>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.06]">
          <div className="grid grid-cols-[1.4fr_0.85fr_0.85fr] gap-3 border-b border-white/[0.06] px-4 py-4 sm:grid-cols-[1.6fr_1fr_1fr] sm:px-6">
            <span className="text-[10.5px] uppercase tracking-[0.12em] text-[#68707E]">Feature</span>
            <span className="text-[10.5px] uppercase tracking-[0.12em] text-[#68707E]">Free</span>
            <span className="border-l border-white/[0.06] pl-3 text-[10.5px] uppercase tracking-[0.12em] text-[#68707E]">
              Pro
            </span>
          </div>

          {COMPARISON_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="border-y border-white/[0.06] px-4 py-3 sm:px-6">
                <p className="text-[11px] text-[#68707E]">{group.title}</p>
              </div>
              {group.rows.map((row) => (
                <div
                  key={`${group.title}-${row.feature}`}
                  className="grid grid-cols-[1.4fr_0.85fr_0.85fr] gap-3 border-b border-white/[0.06] px-4 py-4 last:border-0 sm:grid-cols-[1.6fr_1fr_1fr] sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="text-[12.5px] leading-[1.6] text-[#ECEEF2]">{row.feature}</p>
                    <p className="mt-1 text-[11.5px] leading-[1.6] text-[#68707E]">{row.detail}</p>
                  </div>
                  <div className="flex min-w-0 items-start text-[11.5px] leading-[1.6]">
                    <PlanValue value={row.free} />
                  </div>
                  <div className="flex min-w-0 items-start border-l border-white/[0.06] pl-3 text-[11.5px] leading-[1.6]">
                    <PlanValue value={row.pro} pro />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
