import { ArrowUpRight, ShieldCheck, Star } from 'lucide-react';
import { useMemo } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { consentAllows, setConsentCookie } from '@/lib/consent';
import { useGarage } from '@/lib/store';
import { formatEuro } from '@/lib/utils';

interface InsuranceDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InsuranceDrawer({ open, onOpenChange }: InsuranceDrawerProps) {
  const { activeVehicle } = useGarage();

  const offers = useMemo(() => {
    if (!activeVehicle) return [];
    const base = Math.round(
      Math.max(
        320,
        Math.min(
          2400,
          activeVehicle.current_estimated_value * 0.042 +
            (activeVehicle.body_style === 'suv'
              ? 140
              : activeVehicle.body_style === 'coupe'
                ? 120
                : 0) +
            (new Date().getFullYear() - activeVehicle.year < 3 ? 90 : 0),
        ),
      ),
    );

    return [
      {
        insurer: 'Allianz',
        product: 'Comprehensive Drive',
        premium: base,
        excess: 300,
        rating: 4.7,
        highlight: true,
        perks: ['Windscreen cover', 'Roadside assistance', 'Courtesy car'],
      },
      {
        insurer: 'AXA',
        product: 'Optimal Auto',
        premium: Math.round(base * 0.9),
        excess: 450,
        rating: 4.5,
        highlight: false,
        perks: ['Legal protection', 'Personal accident cover', 'EV-ready'],
      },
      {
        insurer: 'Mapfre',
        product: 'Premium Protection',
        premium: Math.round(base * 1.12),
        excess: 200,
        rating: 4.6,
        highlight: false,
        perks: ['Zero depreciation parts', 'Home assistance', 'Tuning declared'],
      },
    ];
  }, [activeVehicle]);

  const track = (insurer: string) => {
    if (!consentAllows('marketing')) return;
    setConsentCookie(
      'carvia_affiliate',
      JSON.stringify({
        part_id: 'insurance',
        supplier: insurer,
        category: 'insurance',
        clicked_at: new Date().toISOString(),
      }),
      30,
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Vehicle insurance comparison"
      description={
        activeVehicle
          ? `Quotes modelled for your ${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model} · ${activeVehicle.body_style} · ${formatEuro(activeVehicle.current_estimated_value)} insured value`
          : 'Add a vehicle to receive spec-filtered offers.'
      }
      className="sm:max-w-xl"
    >
      {activeVehicle ? (
        <div className="space-y-3">
          {offers.map((offer) => (
            <div
              key={offer.insurer}
              className={
                offer.highlight
                  ? 'relative overflow-hidden rounded-2xl border border-white/20 bg-white/[0.03] p-4'
                  : 'relative rounded-2xl border border-white/[0.06] p-4'
              }
            >
              {offer.highlight ? (
                <span className="absolute right-3 top-3 text-[10.5px] text-slate-400">Best fit</span>
              ) : null}
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-porcelain">
                    {offer.insurer} · {offer.product}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-slate-500">
                    <Star className="h-3 w-3 fill-telemetry-amber text-telemetry-amber" />
                    {offer.rating} · €{offer.excess} excess
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {offer.perks.map((perk) => (
                      <span
                        key={perk}
                        className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[11.5px] text-slate-400"
                      >
                        {perk}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-num text-lg text-porcelain">
                    {formatEuro(offer.premium)}
                    <span className="text-[11.5px] text-slate-500">/mo</span>
                  </p>
                  <a
                    href={`https://insurance.infricar.app/quote/${offer.insurer.toLowerCase()}?make=${encodeURIComponent(
                      activeVehicle.make,
                    )}&model=${encodeURIComponent(activeVehicle.model)}&year=${activeVehicle.year}`}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={() => track(offer.insurer)}
                    className="focus-ring mt-2 inline-flex items-center gap-1 rounded-full bg-porcelain/95 px-3 py-1.5 text-[11.5px] font-semibold text-obsidian transition-transform hover:scale-[1.02]"
                  >
                    Quote
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}

          <p className="px-1 text-[11.5px] leading-relaxed text-slate-500">
            Indicative premiums from partner insurers, filtered by body style, age and insured value.
            Attribution cookies are only written when you accepted marketing cookies. Final pricing
            depends on driver history and postcode.
          </p>
        </div>
      ) : (
        <p className="text-sm text-slate-500">No active vehicle selected.</p>
      )}
    </Dialog>
  );
}
