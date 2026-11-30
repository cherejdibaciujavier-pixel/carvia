import {
  Download,
  Eye,
  EyeOff,
  FileText,
  Gauge,
  ImageOff,
  Lock,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { useUpgrade } from '@/components/billing/UpgradeModal';
import { estimateValue, hasPurchasePrice, valueRetention } from '@/lib/depreciation';
import { useVehiclePhoto } from '@/lib/demoPhotoStore';
import { openResalePassportPdf } from '@/lib/resalePassport';
import { useGarage } from '@/lib/store';
import type { Vehicle } from '@/lib/types';
import { cn, formatDate, formatEuro, formatKm } from '@/lib/utils';

export function ResalePassportDialog({
  vehicle,
  open,
  onOpenChange,
}: {
  vehicle: Vehicle;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { maintenanceFor, fuelFor, entitlements } = useGarage();
  const { openUpgrade } = useUpgrade();
  const { toast } = useToast();
  const [privacy, setPrivacy] = useState(false);
  const photoUrl = useVehiclePhoto(vehicle.id, vehicle.photo_url);

  const logs = maintenanceFor(vehicle.id);
  const fuel = fuelFor(vehicle.id);
  const value = estimateValue(vehicle);
  const retention = valueRetention(vehicle);
  const hasPrice = hasPurchasePrice(vehicle);
  const services = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const masked = privacy && entitlements.canUseBuyerPrivacy;
  const totalFuel = fuel.reduce((sum, log) => sum + log.total_cost, 0);
  const totalService = logs.reduce((sum, log) => sum + log.cost, 0);
  const reference = vehicle.id.replace(/[^a-z0-9]/gi, '').slice(-8).toUpperCase();

  const togglePrivacy = () => {
    if (!entitlements.canUseBuyerPrivacy) {
      openUpgrade('buyerPrivacy');
      return;
    }
    setPrivacy((current) => !current);
  };

  const download = () => {
    if (!entitlements.canExportResalePdf) {
      openUpgrade('resalePdf');
      return;
    }
    const opened = openResalePassportPdf({
      vehicle,
      maintenance: logs,
      fuel,
      privacy: masked,
    });
    if (!opened) {
      toast({
        title: 'Pop-up blocked',
        description: 'Allow pop-ups for Infricar to open the print-ready passport PDF.',
        tone: 'warning',
      });
      return;
    }
    toast({
      title: 'Resale Passport ready',
      description: masked
        ? 'Print or save as PDF. Private prices and notes are masked.'
        : 'Print or save as PDF from the new window.',
      tone: 'success',
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Resale Passport"
      description="A buyer-ready record built from your real photo, mileage timeline and service history."
      className="sm:max-w-3xl"
      footer={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={togglePrivacy}
            aria-pressed={masked}
            className={cn(
              'focus-ring inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[11.5px] transition-colors',
              masked
                ? 'border-white/30 bg-white/[0.08] text-[#ECEEF2]'
                : 'border-white/10 text-slate-400 hover:text-porcelain',
            )}
          >
            {masked ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            Buyer Privacy Mode
            {!entitlements.canUseBuyerPrivacy ? <Lock className="h-3 w-3 text-amber-200" /> : null}
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button variant="premium" onClick={download}>
              <Download className="h-3.5 w-3.5" />
              Download PDF
              {!entitlements.canExportResalePdf ? <Lock className="h-3 w-3" /> : null}
            </Button>
          </div>
        </div>
      }
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070709]">
        {!entitlements.canExportResalePdf ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[-25%] z-20 flex select-none flex-col items-center justify-center gap-12 -rotate-[22deg] opacity-[0.055]"
          >
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex gap-10 whitespace-nowrap">
                {[0, 1, 2].map((cell) => (
                  <span
                    key={cell}
                    className="font-display text-2xl font-semibold uppercase tracking-[0.3em] text-porcelain"
                  >
                    Infricar Preview
                  </span>
                ))}
              </div>
            ))}
          </div>
        ) : null}

        <div className="relative z-10">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
            <div>
              <p className="font-sans text-[11.5px] uppercase tracking-[0.10em] text-slate-500">
                Infricar · Resale Passport
              </p>
              <p className="mt-1 text-[12px] text-porcelain">
                {entitlements.canExportResalePdf ? 'Owner-verified record' : 'Watermarked live preview'}
              </p>
            </div>
            <div className="text-right font-num text-[11.5px] leading-relaxed text-slate-500">
              REF {reference}
              <br />
              {formatDate(new Date())}
            </div>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-[1.05fr_1fr]">
            <div className="relative h-44 overflow-hidden rounded-xl border border-white/[0.06] bg-[radial-gradient(circle_at_50%_20%,rgba(236,238,242,0.06),rgba(7,7,9,0.95)_72%)]">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={`${vehicle.make} ${vehicle.model}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
                  <ImageOff className="h-5 w-5" />
                  <span className="text-[11.5px]">Add a car photo in Garage</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-8">
                <p className="text-[11.5px] text-slate-400">Your photo</p>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-[11.5px] text-slate-400">
                {vehicle.year} · {vehicle.body_style} · {hasPrice ? `${retention}% retained` : 'price not set'}
              </p>
              <h3 className="mt-2 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain">
                {vehicle.make} <span className="text-slate-500">{vehicle.model}</span>
              </h3>
              <p className="mt-1 text-[11.5px] text-slate-500">
                {vehicle.engine} · {vehicle.paint_finish}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                  <p className="flex items-center gap-1 font-sans text-[7.5px] uppercase tracking-[0.12em] text-slate-500">
                    <Gauge className="h-2.5 w-2.5" /> Odometer
                  </p>
                  <p className="font-num mt-1 text-[12px] text-porcelain">
                    {formatKm(vehicle.current_mileage)}
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2">
                  <p className="flex items-center gap-1 font-sans text-[7.5px] uppercase tracking-[0.12em] text-slate-500">
                    <TrendingDown className="h-2.5 w-2.5" /> Est. value
                  </p>
                  <p className="font-num mt-1 text-[12px] text-porcelain">
                    {hasPrice ? formatEuro(value) : '—'}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
                <span className="text-[11.5px] text-slate-500">Documented spend</span>
                <span className="font-num text-[11.5px] text-porcelain">
                  {masked ? '•••' : formatEuro(totalFuel + totalService)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 border-t border-white/[0.06] px-5 py-4 sm:grid-cols-[0.9fr_1.1fr]">
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-sans text-[11.5px] uppercase tracking-[0.10em] text-slate-500">
                  Mileage timeline
                </p>
                <span className="font-num text-[11.5px] text-slate-500">
                  {formatKm(vehicle.purchase_mileage)} → {formatKm(vehicle.current_mileage)}
                </span>
              </div>
              <ul className="mt-2 max-h-[164px] space-y-0 overflow-y-auto">
                <li className="flex items-baseline justify-between gap-2 border-b border-white/[0.04] py-1.5">
                  <span className="font-num text-[11.5px] text-slate-500">
                    {formatDate(vehicle.created_at)}
                  </span>
                  <span className="min-w-0 flex-1 truncate pl-2 text-[11.5px] text-silver">Acquired</span>
                  <span className="font-num text-[11.5px] text-slate-400">
                    {formatKm(vehicle.purchase_mileage)}
                  </span>
                </li>
                {services.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-baseline justify-between gap-2 border-b border-white/[0.04] py-1.5"
                  >
                    <span className="font-num text-[11.5px] text-slate-500">{formatDate(log.date)}</span>
                    <span className="min-w-0 flex-1 truncate pl-2 text-[11.5px] text-silver">
                      {log.service_type}
                    </span>
                    <span className="font-num text-[11.5px] text-slate-400">
                      {formatKm(log.mileage_at_service)}
                    </span>
                  </li>
                ))}
                <li className="flex items-baseline justify-between gap-2 py-1.5">
                  <span className="font-num text-[11.5px] text-slate-500">
                    {formatDate(new Date())}
                  </span>
                  <span className="min-w-0 flex-1 truncate pl-2 text-[11.5px] text-[#ECEEF2]">
                    Current odometer
                  </span>
                  <span className="font-num text-[11.5px] text-porcelain">
                    {formatKm(vehicle.current_mileage)}
                  </span>
                </li>
              </ul>
            </div>

            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-sans text-[11.5px] uppercase tracking-[0.10em] text-slate-500">
                  Service history
                </p>
                <span className="font-num text-[11.5px] text-slate-500">{services.length} records</span>
              </div>
              <div className="mt-2 max-h-[164px] overflow-y-auto rounded-lg border border-white/[0.06]">
                {services.length ? (
                  <table className="w-full text-left">
                    <thead className="sticky top-0 bg-[#0b0b10]">
                      <tr className="font-sans text-[7.5px] uppercase tracking-[0.1em] text-slate-500">
                        <th className="px-2 py-1.5 font-normal">Date</th>
                        <th className="px-2 py-1.5 font-normal">Service</th>
                        <th className="px-2 py-1.5 text-right font-normal">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {services.map((log) => (
                        <tr key={log.id} className="border-t border-white/[0.04]">
                          <td className="whitespace-nowrap px-2 py-1.5 font-num text-[11.5px] text-slate-500">
                            {formatDate(log.date)}
                          </td>
                          <td className="px-2 py-1.5">
                            <p className="text-[11.5px] leading-snug text-silver">{log.service_type}</p>
                            <p className="truncate text-[11.5px] text-slate-500">
                              {masked ? 'Private note' : log.notes || '-'}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-2 py-1.5 text-right font-num text-[11.5px] text-porcelain">
                            {masked ? '•••' : formatEuro(log.cost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="px-3 py-6 text-center text-[11.5px] text-slate-500">
                    No service records yet.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-5 py-3">
            <p className="flex items-center gap-1.5 text-[11.5px] text-slate-500">
              <FileText className="h-3 w-3" />
              {fuel.length} fuel records · {services.length} services · valuation modelled
            </p>
            {masked ? (
              <span className="flex items-center gap-1 font-sans text-[11.5px] uppercase tracking-[0.12em] text-[#ECEEF2]">
                <ShieldCheck className="h-3 w-3" /> Prices & notes masked
              </span>
            ) : (
              <span className="font-sans text-[11.5px] uppercase tracking-[0.12em] text-slate-500">
                {entitlements.canExportResalePdf ? 'Full record' : 'Preview'}
              </span>
            )}
          </div>
        </div>
      </div>

      {!entitlements.canExportResalePdf ? (
        <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-slate-500">
          <Lock className="h-3 w-3 text-amber-200" />
          Free previews are watermarked. Pro unlocks the PDF and Buyer Privacy Mode.
        </p>
      ) : null}
    </Dialog>
  );
}
