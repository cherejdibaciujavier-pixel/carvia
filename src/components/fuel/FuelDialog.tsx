import { useEffect, useMemo, useState } from 'react';
import { Fuel } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Money } from '@/components/ui/money';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { consumptionL100, lastFullTank } from '@/lib/fuel';
import { useGarage } from '@/lib/store';
import { formatEuroCents, isoDate } from '@/lib/utils';

interface FuelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  station?: string;
  coords?: { lat: number; lng: number } | null;
}

export function FuelDialog({ open, onOpenChange, station, coords }: FuelDialogProps) {
  const { activeVehicle, addFuelLog, fuelFor } = useGarage();
  const { toast } = useToast();

  const [liters, setLiters] = useState('');
  const [price, setPrice] = useState('');
  const [mileage, setMileage] = useState('');
  const [stationName, setStationName] = useState('');
  const [fullTank, setFullTank] = useState(true);
  const [date, setDate] = useState(isoDate());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLiters('');
    setPrice('');
    setMileage(String(activeVehicle?.current_mileage ?? ''));
    setStationName(station ?? '');
    setFullTank(true);
    setDate(isoDate());
    setError(null);
  }, [activeVehicle?.current_mileage, open, station]);

  const logs = activeVehicle ? fuelFor(activeVehicle.id) : [];
  const previousFull = useMemo(() => lastFullTank(logs), [logs]);
  const numericLiters = Number(liters) || 0;
  const numericPrice = Number(price) || 0;
  const numericMileage = Number(mileage) || 0;
  const distance = previousFull ? numericMileage - previousFull.mileage : 0;
  const preview =
    fullTank && previousFull && distance > 20 && numericLiters > 0
      ? consumptionL100(numericLiters, distance)
      : null;
  const total = numericLiters * numericPrice;

  const submit = () => {
    if (!activeVehicle) return;
    if (numericLiters <= 0) {
      setError('Enter the litres added.');
      return;
    }
    if (numericPrice <= 0) {
      setError('Enter the price per litre.');
      return;
    }
    if (numericMileage < (previousFull?.mileage ?? 0)) {
      setError('Odometer cannot be lower than the last refuel.');
      return;
    }
    const result = addFuelLog(activeVehicle.id, {
      liters: numericLiters,
      price_per_liter: numericPrice,
      mileage: Math.round(numericMileage),
      station_name: stationName || 'Unlabelled station',
      location_coords: coords ?? null,
      is_full_tank: fullTank,
      date,
    });
    if (!result.ok) {
      setError(result.error ?? 'Unable to save this refuel.');
      return;
    }
    toast({
      title: 'Fuel log saved',
      description: preview
        ? `${preview.toFixed(1)} L/100 km on this tank · ${formatEuroCents(total)}`
        : `${numericLiters.toFixed(1)} L · ${formatEuroCents(total)}`,
      tone: 'success',
    });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log a refuel"
      description="Full-to-full entries produce the real consumption figure for this car."
    >
      <div className="space-y-4">
        {station ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-telemetry-emerald/20 bg-telemetry-emerald/[0.07] px-3.5 py-2.5">
            <Fuel className="h-4 w-4 text-telemetry-emerald" />
            <p className="text-[11.5px] text-telemetry-emerald/90">
              Station detected nearby, name pre-filled
            </p>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="fuel-liters">Litres</Label>
            <Input
              id="fuel-liters"
              type="number"
              inputMode="decimal"
              step="0.01"
              placeholder="51.0"
              value={liters}
              onChange={(event) => setLiters(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="fuel-price">Price per litre (€)</Label>
            <Input
              id="fuel-price"
              type="number"
              inputMode="decimal"
              step="0.001"
              placeholder="1.799"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="fuel-mileage">Odometer (km)</Label>
            <Input
              id="fuel-mileage"
              type="number"
              inputMode="numeric"
              value={mileage}
              onChange={(event) => setMileage(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="fuel-date">Date</Label>
            <Input
              id="fuel-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="fuel-station">Station</Label>
            <Input
              id="fuel-station"
              placeholder="Repsol A-2 km 24"
              value={stationName}
              onChange={(event) => setStationName(event.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/25 px-4 py-3">
          <div>
            <p className="text-xs font-medium text-porcelain">Full tank</p>
            <p className="text-[11.5px] text-slate-500">Required for full-to-full consumption</p>
          </div>
          <Switch checked={fullTank} onCheckedChange={setFullTank} label="Full tank" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
            <p className="text-[11.5px] uppercase tracking-[0.10em] text-slate-500">Total</p>
            <p className="font-num mt-1 text-lg text-porcelain">
              <Money value={total} />
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
            <p className="text-[11.5px] uppercase tracking-[0.10em] text-[#68707E]">
              Real consumption
            </p>
            <p className="font-num mt-1 text-lg text-porcelain">
              {preview ? `${preview.toFixed(1)} L/100` : 'N/A'}
            </p>
            {previousFull ? (
              <p className="mt-0.5 text-[11.5px] text-slate-500">
                Since {Math.round(distance).toLocaleString('en-GB')} km
              </p>
            ) : null}
          </div>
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
            Save refuel
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
