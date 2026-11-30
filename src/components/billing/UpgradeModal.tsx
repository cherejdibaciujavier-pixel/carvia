import { ArrowRight, Check, Lock, Wallet } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AccessCodeForm } from '@/components/billing/AccessCodeForm';
import { AmbientVideo } from '@/components/effects/AmbientVideo';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Money } from '@/components/ui/money';
import { useToast } from '@/components/ui/toast';
import {
  CHECKOUT_SETUP_HINT,
  isStripeConfigured,
  startStripeCheckout,
  type BillingInterval,
} from '@/lib/billing';
import { useI18n } from '@/i18n';
import { PRO_ONLY_FEATURES } from '@/lib/plans';
import { PRO_PRICING } from '@/lib/entitlements';
import { useAuth, useGarage } from '@/lib/store';
import { cn } from '@/lib/utils';

export type UpgradeReason =
  | 'vehicles'
  | 'vault'
  | 'resalePdf'
  | 'buyerPrivacy'
  | 'analytics'
  | 'csv'
  | 'generic';

const COPY: Record<
  UpgradeReason,
  { label: string; title: string; subtitle: string; highlight: string }
> = {
  vehicles: {
    label: 'Multi-vehicle garage',
    title: 'One garage. Every car you own.',
    subtitle:
      'Bring the second car, the weekend toy and the project into one cockpit without losing a single log.',
    highlight:
      'Unlimited vehicles, each with its own photo, framing, reminders and watermarked Resale Passport.',
  },
  vault: {
    label: 'Unlimited cloud vault',
    title: 'Archive every invoice. Forever.',
    subtitle:
      'Insurance, ITP, registration, warranty photos and every service invoice in one buyer-ready vault.',
    highlight:
      'The 3-file Free vault becomes unlimited. OCR scans and text-only logs stay free and untouched.',
  },
  resalePdf: {
    label: 'Executive Resale Passport',
    title: 'Hand buyers a passport, not a folder of receipts.',
    subtitle:
      'Export the same live passport you preview: photo, mileage timeline, service history and valuation.',
    highlight:
      'Executive Resale Passport PDF, ready to print or send the day you list the car.',
  },
  buyerPrivacy: {
    label: 'Buyer Privacy Mode',
    title: 'Share the car. Not your numbers.',
    subtitle:
      'Present the passport with confidence while purchase prices, service costs and private notes stay masked.',
    highlight:
      'Buyer Privacy Mode hides private prices and notes in the live preview and the exported PDF.',
  },
  analytics: {
    label: 'True cost analytics',
    title: 'Know what every kilometre really costs.',
    subtitle:
      'Direct spend is only half the story. Add depreciation and live market value to see the real number.',
    highlight:
      'Real-time market valuation, a 12-month depreciation curve and True Cost / km, recalculated with every trip.',
  },
  csv: {
    label: 'Raw data export',
    title: 'Your data, in any spreadsheet.',
    subtitle:
      'Every refuel and service record, cleanly exported for your accountant, your spreadsheet or your own archive.',
    highlight:
      'One-click UTF-8 CSV / Excel export with dates, odometers, litres, prices, stations and notes.',
  },
  generic: {
    label: 'Infricar Pro',
    title: 'Everything the cockpit can do.',
    subtitle:
      'The full ownership stack for people who keep their cars properly: unlimited cars, vault, passport and analytics.',
    highlight:
      'Unlimited vehicles, unlimited Cloud Vault, Resale Passport PDF, Buyer Privacy Mode and raw exports.',
  },
};

interface UpgradeContextValue {
  openUpgrade: (reason?: UpgradeReason) => void;
}

const UpgradeContext = createContext<UpgradeContextValue | null>(null);

export function UpgradeProvider({ children }: { children: ReactNode }) {
  const [reason, setReason] = useState<UpgradeReason | null>(null);
  const openUpgrade = useCallback((next: UpgradeReason = 'generic') => setReason(next), []);
  const value = useMemo(() => ({ openUpgrade }), [openUpgrade]);

  return (
    <UpgradeContext.Provider value={value}>
      {children}
      <UpgradeModal
        open={reason !== null}
        reason={reason ?? 'generic'}
        onOpenChange={(open) => {
          if (!open) setReason(null);
        }}
      />
    </UpgradeContext.Provider>
  );
}

export function useUpgrade() {
  const context = useContext(UpgradeContext);
  if (!context) throw new Error('useUpgrade must be used inside <UpgradeProvider>');
  return context;
}

const PLAN_POINTS = ['Unlimited vehicles', ...PRO_ONLY_FEATURES.slice(0, 4)] as const;

function UpgradeModal({
  open,
  reason,
  onOpenChange,
}: {
  open: boolean;
  reason: UpgradeReason;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const { mode, entitlements, setPreviewTier, upgradeLocally } = useGarage();
  const { canSelfActivate } = useAuth();
  const { toast } = useToast();
  const [interval, setInterval] = useState<BillingInterval>('annual');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = COPY[reason];
  const isPro = entitlements.isPro;

  useEffect(() => {
    if (!open) return;
    setInterval('annual');
    setError(null);
    setPending(false);
  }, [open, reason]);

  const annual = interval === 'annual';
  const monthlyPrice = annual ? PRO_PRICING.annualMonthly : PRO_PRICING.monthly;

  const previewPro = () => {
    setPreviewTier('premium');
    toast({
      title: 'Pro preview enabled',
      description: 'Every Pro surface is unlocked for this demo session.',
      tone: 'success',
    });
    onOpenChange(false);
  };

  const activateLocal = async () => {
    setPending(true);
    const result = await upgradeLocally();
    setPending(false);
    if (!result.ok) {
      setError(result.message ?? CHECKOUT_SETUP_HINT);
      return;
    }
    toast({
      title: 'Pro unlocked locally',
      description: 'This device account now has the full Pro entitlement set.',
      tone: 'success',
    });
    onOpenChange(false);
  };

  const checkout = async () => {
    setPending(true);
    setError(null);
    const result = await startStripeCheckout(interval);
    if (!result.ok) {
      setError(result.message);
      setPending(false);
      return;
    }
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isPro ? 'Pro is already active' : copy.title}
      description={isPro ? 'Every Pro surface is unlocked on this account.' : copy.subtitle}
      className="sm:max-w-2xl"
    >
      <div className="space-y-4">
        {!isPro ? (
          <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]">
            <AmbientVideo
              src="/media/higgsfield/carbon-card.mp4"
              poster="/media/higgsfield/carbon-card-poster.jpg"
              opacity={0.42}
              scrim="left"
            />
            <div className="relative p-5">
              <p className="text-[11.5px] text-[#949BA8]">{copy.label}</p>
              <p className="mt-2 max-w-md text-[12px] leading-relaxed text-[#ECEEF2]">
                {copy.highlight}
              </p>
            </div>
          </div>
        ) : null}

        {!isPro ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0F1116] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] text-[#949BA8]">Infricar Pro</p>
              <span className="text-[10.5px] text-[#68707E]">Save 35% annually</span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Billing interval">
              <button
                type="button"
                aria-pressed={annual}
                onClick={() => setInterval('annual')}
                className={cn(
                  'focus-ring rounded-xl border px-3 py-2.5 text-left transition-colors',
                  annual
                    ? 'border-white/30 bg-white/[0.05]'
                    : 'border-white/[0.08] hover:border-white/15',
                )}
              >
                <span className="text-[11.5px] font-medium text-porcelain">{t.upgrade.annual}</span>
                <span className="mt-1 block font-num text-[11px] text-[#68707E]">€39 / yr</span>
              </button>
              <button
                type="button"
                aria-pressed={!annual}
                onClick={() => setInterval('monthly')}
                className={cn(
                  'focus-ring rounded-xl border px-3 py-2.5 text-left transition-colors',
                  !annual
                    ? 'border-white/30 bg-white/[0.05]'
                    : 'border-white/[0.08] hover:border-white/15',
                )}
              >
                <span className="text-[11.5px] font-medium text-porcelain">{t.upgrade.monthly}</span>
                <span className="mt-1 block font-num text-[11px] text-[#68707E]">€4.99 / mo</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-num font-num-lg text-4xl text-porcelain" aria-live="polite">
                  <Money value={monthlyPrice} />
                  <span className="num-unit ml-1">{t.upgrade.perMonth}</span>
                </p>
                <p className="mt-2 text-[11px] text-[#68707E]">
                  {annual ? 'Billed €39 yearly, VAT included' : 'Cancel anytime, VAT included'}
                </p>
              </div>
            </div>

            <ul className="mt-4 grid gap-2 border-t border-white/[0.06] pt-4 sm:grid-cols-2">
              {PLAN_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2 text-[11.5px] leading-snug text-[#949BA8]">
                  <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#68707E]" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {isPro ? (
          <div className="rounded-2xl border border-white/[0.06] bg-[#0F1116] p-4">
            <p className="flex items-center gap-2 text-[12px] text-[#ECEEF2]">
              <Check className="h-4 w-4 text-[#68707E]" />
              Unlimited vehicles, unlimited vault and executive exports are live.
            </p>
            <p className="mt-1 text-[11.5px] text-[#68707E]">
              Switch the demo preview to Free to test every upgrade trigger.
            </p>
          </div>
        ) : null}

        {mode === 'demo' && !isPro ? (
          <p className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-[#0F1116] px-3 py-2 text-[11.5px] leading-relaxed text-[#68707E]">
            <Wallet className="mt-0.5 h-3 w-3 shrink-0 text-[#68707E]" />
            Demo never charges. Preview Pro instantly, or connect Stripe for real checkout.
          </p>
        ) : null}

        {mode !== 'demo' && !isPro ? (
          <div className="rounded-2xl border border-white/[0.07] bg-black/20 p-4">
            <p className="text-[12px] text-[#949BA8]">Have an access code?</p>
            <AccessCodeForm className="mt-3" />
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl border border-telemetry-amber/20 bg-telemetry-amber/[0.05] px-3.5 py-3">
            <p className="text-[11.5px] leading-relaxed text-telemetry-amber">{error}</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#68707E]">
              VITE_STRIPE_PRICE_MONTHLY · VITE_STRIPE_PRICE_ANNUAL
            </p>
            {canSelfActivate && mode !== 'demo' ? (
              <button
                type="button"
                onClick={() => void activateLocal()}
                disabled={pending}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-1 text-[11.5px] font-medium text-[#ECEEF2]"
              >
                <Lock className="h-3 w-3" />
                Activate local dev Pro
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-[#68707E]">
          {isStripeConfigured ? 'Secure Stripe checkout · VAT included' : 'Pro · €4.99 / mo or €39 / yr'}
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {isPro ? 'Close' : 'Not now'}
          </Button>
          {!isPro && mode === 'demo' ? (
            <Button variant="premium" onClick={previewPro}>
              Preview Pro
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          {!isPro && mode !== 'demo' ? (
            <Button
              variant="premium"
              onClick={() => void checkout()}
              disabled={pending}
            >
              {pending ? 'Opening checkout…' : 'Continue to secure checkout'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          {isPro ? (
            <Button onClick={() => onOpenChange(false)}>Back to the cockpit</Button>
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
