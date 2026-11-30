import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { useI18n } from '@/i18n';
import { currencyAffix, formatNumber } from '@/i18n/format';
import { useGarage } from '@/lib/store';
import type { Vehicle } from '@/lib/types';

/**
 * The Garage edit form. It is also what the "Set purchase price" prompt opens,
 * so the price input is first and always visible, even when the car was added
 * without one.
 */
export function VehicleDetailsDialog({
  open,
  onOpenChange,
  vehicle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: Vehicle;
}) {
  const { updateVehicleDetails } = useGarage();
  const { toast } = useToast();
  const { t } = useI18n();
  const affix = currencyAffix();

  const [engine, setEngine] = useState(vehicle.engine);
  const [mileage, setMileage] = useState(String(vehicle.current_mileage));
  const [purchaseMileage, setPurchaseMileage] = useState(
    vehicle.purchase_mileage > 0 ? String(vehicle.purchase_mileage) : '',
  );
  const [purchasePrice, setPurchasePrice] = useState(
    vehicle.purchase_price > 0 ? String(vehicle.purchase_price) : '',
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEngine(vehicle.engine);
    setMileage(String(vehicle.current_mileage));
    setPurchaseMileage(vehicle.purchase_mileage > 0 ? String(vehicle.purchase_mileage) : '');
    setPurchasePrice(vehicle.purchase_price > 0 ? String(vehicle.purchase_price) : '');
    setError(null);
  }, [open, vehicle]);

  const submit = () => {
    const currentMileage = Number(mileage);
    const purchaseKm = purchaseMileage.trim() === '' ? currentMileage : Number(purchaseMileage);
    const price = purchasePrice.trim() === '' ? 0 : Number(purchasePrice);

    if (!Number.isFinite(currentMileage) || currentMileage < 0) {
      setError('Enter a valid odometer reading.');
      return;
    }
    if (!Number.isFinite(purchaseKm) || purchaseKm < 0) {
      setError('Enter the mileage when you bought the car.');
      return;
    }
    if (purchaseKm > currentMileage) {
      setError('Mileage at purchase cannot exceed the current odometer.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a purchase price, or leave it empty if you would rather not.');
      return;
    }

    const result = updateVehicleDetails(vehicle.id, {
      engine,
      current_mileage: Math.round(currentMileage),
      purchase_mileage: Math.round(purchaseKm),
      purchase_price: Math.round(price),
    });
    if (!result.ok) {
      setError(result.error ?? 'The details could not be saved.');
      return;
    }
    toast({
      title: 'Car details updated',
      description: price > 0 ? 'Value and depreciation recalculated.' : 'Purchase price cleared.',
      tone: 'success',
    });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit car details"
      description="Engine, odometer and what you paid. Value and service intervals recalculate instantly."
    >
      <div className="space-y-4">
        <div>
          <Label htmlFor="details-purchase-price">{t.purchase.price}</Label>
          <div className="relative">
            {affix.before ? (
              <span
                translate="no"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] text-[#68707E]"
              >
                {affix.symbol}
              </span>
            ) : null}
            <Input
              id="details-purchase-price"
              type="number"
              inputMode="decimal"
              min="0"
              placeholder={formatNumber(14500)}
              className={affix.before ? 'pl-9' : 'pr-9'}
              value={purchasePrice}
              onChange={(event) => setPurchasePrice(event.target.value)}
            />
            {affix.before ? null : (
              <span
                translate="no"
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[15px] text-[#68707E]"
              >
                {affix.symbol}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#68707E]">{t.purchase.hint}</p>
        </div>

        <div>
          <Label htmlFor="details-engine">Engine</Label>
          <Input
            id="details-engine"
            value={engine}
            placeholder="e.g. 1.6 TDI 110"
            onChange={(event) => setEngine(event.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="details-mileage">{t.purchase.currentMileage}</Label>
            <Input
              id="details-mileage"
              type="number"
              inputMode="numeric"
              min="0"
              value={mileage}
              onChange={(event) => setMileage(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="details-purchase-mileage">{t.purchase.mileage}</Label>
            <Input
              id="details-purchase-mileage"
              type="number"
              inputMode="numeric"
              min="0"
              value={purchaseMileage}
              placeholder={mileage.trim() === '' ? formatNumber(0) : formatNumber(Number(mileage))}
              onChange={(event) => setPurchaseMileage(event.target.value)}
            />
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#68707E]">
              {t.purchase.mileageHint}
            </p>
          </div>
        </div>

        {error ? (
          <p className="rounded-xl border border-telemetry-crimson/25 bg-telemetry-crimson/10 px-3 py-2 text-xs text-telemetry-crimson">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t.actions.cancel}
          </Button>
          <Button onClick={submit}>{t.actions.save}</Button>
        </div>
      </div>
    </Dialog>
  );
}
