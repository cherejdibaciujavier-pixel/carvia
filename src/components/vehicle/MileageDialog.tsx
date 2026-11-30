import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { estimateValue, hasPurchasePrice } from '@/lib/depreciation';
import { useGarage } from '@/lib/store';
import { formatEuro, formatKm } from '@/lib/utils';

export function MileageDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { activeVehicle, updateVehicleMileage } = useGarage();
  const { toast } = useToast();
  const [mileage, setMileage] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMileage(String(activeVehicle?.current_mileage ?? ''));
    setError(null);
  }, [activeVehicle?.current_mileage, open]);

  const numeric = Number(mileage);
  const hasPrice = activeVehicle ? hasPurchasePrice(activeVehicle) : false;
  const preview =
    activeVehicle &&
    hasPrice &&
    Number.isFinite(numeric) &&
    numeric >= 0 &&
    numeric <= 2_000_000
      ? estimateValue({ ...activeVehicle, current_mileage: numeric })
      : null;

  const submit = () => {
    if (!activeVehicle) return;
    if (!Number.isFinite(numeric) || numeric < 0) {
      setError('Enter a valid odometer reading.');
      return;
    }
    if (numeric < activeVehicle.current_mileage) {
      setError('Odometer can only move forward. Contact support for a correction.');
      return;
    }
    updateVehicleMileage(activeVehicle.id, numeric);
    toast({
      title: 'Odometer updated',
      description: `${formatKm(numeric)} · ${preview ? `estimated value ${formatEuro(preview)}` : 'add a purchase price to model value'}`,
      tone: 'success',
    });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Update odometer"
      description="Manual mileage entries immediately recalculate depreciation and every service interval."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/25 px-4 py-3">
          <div>
            <p className="text-[11.5px] uppercase tracking-[0.10em] text-slate-500">Current</p>
            <p className="font-num mt-1 text-sm text-porcelain">
              {formatKm(activeVehicle?.current_mileage ?? 0)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11.5px] uppercase tracking-[0.10em] text-slate-500">Estimated value</p>
            <p className="font-num mt-1 text-sm text-telemetry-cyan">
              {hasPrice ? formatEuro(preview ?? activeVehicle?.current_estimated_value ?? 0) : '—'}
            </p>
          </div>
        </div>

        <div>
          <Label htmlFor="odometer">New odometer (km)</Label>
          <Input
            id="odometer"
            type="number"
            inputMode="numeric"
            value={mileage}
            onChange={(event) => setMileage(event.target.value)}
          />
        </div>

        {error ? (
          <p className="rounded-xl border border-telemetry-crimson/25 bg-telemetry-crimson/10 px-3 py-2 text-xs text-telemetry-crimson">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!activeVehicle}>
            Update mileage
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
