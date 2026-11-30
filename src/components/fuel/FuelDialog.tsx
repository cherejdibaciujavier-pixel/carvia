import { useEffect, useMemo, useRef, useState } from 'react';
import { Fuel } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { StationPicker } from '@/components/fuel/StationPicker';
import { useI18n } from '@/i18n';
import { formatPricePerLiter } from '@/i18n/format';
import { consumptionL100, lastFullTank, type Coords } from '@/lib/fuel';
import {
  FUEL_TYPES,
  NEARBY_RADIUS_KM,
  fuelTypeFromEngine,
  loadNearbyStations,
  reportStationPrice,
  requestCoords,
  type FuelType,
  type GeoFailure,
  type NearbyStation,
} from '@/lib/fuelStations';
import { useAuth, useGarage } from '@/lib/store';
import { formatEuroCents, formatNumber, isoDate } from '@/lib/utils';

interface FuelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  station?: string;
  coords?: Coords | null;
}

const FUEL_TYPE_KEY = 'infricar.fuel-type.v1';

const readValue = (raw: string) => {
  const value = Number.parseFloat(String(raw).replace(',', '.'));
  return Number.isFinite(value) ? Math.max(0, value) : 0;
};

const twoDecimals = (value: number) => (Math.round(value * 100) / 100).toFixed(2);

export function FuelDialog({ open, onOpenChange, station, coords }: FuelDialogProps) {
  const { activeVehicle, addFuelLog, fuelFor } = useGarage();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const copy = t.fuel;

  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const [liters, setLiters] = useState('');
  const [mileage, setMileage] = useState('');
  const [stationName, setStationName] = useState('');
  const [stationKey, setStationKey] = useState<string | null>(null);
  const [fullTank, setFullTank] = useState(true);
  const [date, setDate] = useState(isoDate());
  const [fuelType, setFuelType] = useState<FuelType>('diesel');
  const [error, setError] = useState<string | null>(null);

  const [nearby, setNearby] = useState<NearbyStation[]>([]);
  const [locating, setLocating] = useState(false);
  const [loadingStations, setLoadingStations] = useState(false);
  const [failure, setFailure] = useState<GeoFailure | null>(null);
  const [lookupEmpty, setLookupEmpty] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const coordsRef = useRef<Coords | null>(null);

  /* Fresh form on every open; the vehicle's engine picks the fuel grade. */
  useEffect(() => {
    if (!open) return;
    setAmount('');
    setPrice('');
    setLiters('');
    setMileage(String(activeVehicle?.current_mileage ?? ''));
    setStationName(station ?? '');
    setStationKey(null);
    setFullTank(true);
    setDate(isoDate());
    setError(null);
    setNearby([]);
    setFailure(null);
    setLookupEmpty(false);
    setLocating(true);
    coordsRef.current = coords ?? null;

    const stored = window.localStorage.getItem(FUEL_TYPE_KEY) as FuelType | null;
    setFuelType(
      stored && FUEL_TYPES.includes(stored)
        ? stored
        : fuelTypeFromEngine(activeVehicle?.engine ?? ''),
    );
  }, [activeVehicle?.current_mileage, activeVehicle?.engine, coords, open, station]);

  /* GPS once per open, then prices for the chosen grade. */
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const run = async () => {
      let point = coordsRef.current;
      if (!point) {
        const located = await requestCoords();
        if (cancelled) return;
        if (!located.coords) {
          setLocating(false);
          setFailure(located.failure);
          return;
        }
        point = located.coords;
        coordsRef.current = point;
      }

      setLocating(false);
      setLoadingStations(true);
      const found = await loadNearbyStations(point, fuelType);
      if (cancelled) return;
      setNearby(found.stations);
      setLookupEmpty(found.stations.length === 0);
      setLoadingStations(false);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [fuelType, open, retryToken]);

  const logs = activeVehicle ? fuelFor(activeVehicle.id) : [];
  const previousFull = useMemo(() => lastFullTank(logs), [logs]);

  const litersValue = readValue(liters);
  const priceValue = readValue(price);
  const amountValue = readValue(amount);
  const numericMileage = readValue(mileage);
  const distance = previousFull ? numericMileage - previousFull.mileage : 0;
  const preview =
    fullTank && previousFull && distance > 20 && litersValue > 0
      ? consumptionL100(litersValue, distance)
      : null;
  const total = amountValue > 0 ? amountValue : litersValue * priceValue;

  /* Amount and litres stay in sync; the last field the driver touched wins. */
  const changeAmount = (raw: string) => {
    setAmount(raw);
    const paid = readValue(raw);
    if (paid > 0 && priceValue > 0) setLiters(twoDecimals(paid / priceValue));
  };

  const changePrice = (raw: string) => {
    setPrice(raw);
    const unit = readValue(raw);
    if (unit <= 0) return;
    if (amountValue > 0) setLiters(twoDecimals(amountValue / unit));
    else if (litersValue > 0) setAmount(twoDecimals(litersValue * unit));
  };

  const changeLiters = (raw: string) => {
    setLiters(raw);
    const volume = readValue(raw);
    if (volume > 0 && priceValue > 0) setAmount(twoDecimals(volume * priceValue));
  };

  const changeFuelType = (next: string) => {
    const value = next as FuelType;
    setFuelType(value);
    window.localStorage.setItem(FUEL_TYPE_KEY, value);
  };

  const selectStation = (entry: NearbyStation) => {
    setStationName(entry.name);
    setStationKey(entry.key);
    if (entry.price) {
      setPrice(String(entry.price));
      if (amountValue > 0) setLiters(twoDecimals(amountValue / entry.price));
    }
  };

  const retry = () => {
    setFailure(null);
    setLocating(true);
    setRetryToken((token) => token + 1);
  };

  const submit = () => {
    if (!activeVehicle) return;
    if (litersValue <= 0) {
      setError(copy.errors.liters);
      return;
    }
    if (priceValue <= 0) {
      setError(copy.errors.price);
      return;
    }
    if (numericMileage < (previousFull?.mileage ?? 0)) {
      setError(copy.errors.odometer);
      return;
    }

    const paid = amountValue > 0 ? amountValue : litersValue * priceValue;
    const result = addFuelLog(activeVehicle.id, {
      liters: litersValue,
      price_per_liter: priceValue,
      total_cost: paid,
      mileage: Math.round(numericMileage),
      station_name: stationName.trim() || copy.station,
      station_key: stationKey,
      fuel_type: fuelType,
      location_coords: coordsRef.current,
      is_full_tank: fullTank,
      date,
      logged_at: new Date().toISOString(),
    });

    if (!result.ok) {
      setError(result.error ?? copy.errors.save);
      return;
    }

    const selected = nearby.find((entry) => entry.key === stationKey);
    if (selected && user) void reportStationPrice(selected, fuelType, priceValue, user.id);

    toast({
      title: copy.saved,
      description: preview
        ? `${preview.toFixed(1)} L/100 km · ${formatEuroCents(paid)}`
        : `${formatNumber(litersValue, 2)} L · ${formatEuroCents(paid)}`,
      tone: 'success',
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={copy.title} description={copy.description}>
      <div className="space-y-4">
        {station ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-telemetry-emerald/20 bg-telemetry-emerald/[0.07] px-3.5 py-2.5">
            <Fuel className="h-4 w-4 shrink-0 text-telemetry-emerald" />
            <p className="text-[11.5px] text-telemetry-emerald/90" translate="no">
              {station}
            </p>
            <span className="ms-auto shrink-0 text-[10.5px] text-telemetry-emerald/70">
              {NEARBY_RADIUS_KM} km
            </span>
          </div>
        ) : null}

        <StationPicker
          fuel={copy}
          stations={nearby}
          locating={locating}
          loading={loadingStations}
          failure={failure}
          lookupEmpty={lookupEmpty}
          selectedKey={stationKey}
          onSelect={selectStation}
          onRetry={retry}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="fuel-amount">{copy.amount}</Label>
            <Input
              id="fuel-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="50.00"
              value={amount}
              onChange={(event) => changeAmount(event.target.value)}
            />
            <p className="mt-1.5 text-[11px] leading-[1.5] text-[#68707E]">{copy.amountHint}</p>
          </div>

          <div>
            <Label htmlFor="fuel-price">{copy.price}</Label>
            <Input
              id="fuel-price"
              type="number"
              inputMode="decimal"
              step="0.001"
              min="0"
              placeholder="1.489"
              value={price}
              onChange={(event) => changePrice(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="fuel-liters">{copy.liters}</Label>
            <Input
              id="fuel-liters"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="33.58"
              value={liters}
              onChange={(event) => changeLiters(event.target.value)}
            />
          </div>

          {amountValue > 0 && priceValue > 0 ? (
            <div className="sm:col-span-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <p className="font-num text-[12px] text-porcelain" translate="no">
                {formatEuroCents(amountValue)} / {formatPricePerLiter(priceValue)}/L ={' '}
                {formatNumber(litersValue, 2)} L
              </p>
              <p className="mt-0.5 text-[10.5px] text-[#68707E]">{copy.litersHint}</p>
            </div>
          ) : null}

          <div className="sm:col-span-2">
            <Label htmlFor="fuel-station">{copy.station}</Label>
            <Input
              id="fuel-station"
              placeholder={copy.stationPlaceholder}
              value={stationName}
              onChange={(event) => {
                setStationName(event.target.value);
                setStationKey(null);
              }}
            />
          </div>

          <div>
            <Label htmlFor="fuel-type">{copy.type}</Label>
            <Select
              id="fuel-type"
              value={fuelType}
              onChange={(event) => changeFuelType(event.target.value)}
              options={FUEL_TYPES.map((value) => ({ value, label: copy.types[value] }))}
            />
          </div>
          <div>
            <Label htmlFor="fuel-mileage">{copy.odometer}</Label>
            <Input
              id="fuel-mileage"
              type="number"
              inputMode="numeric"
              min="0"
              value={mileage}
              onChange={(event) => setMileage(event.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="fuel-date">{copy.date}</Label>
            <Input
              id="fuel-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-black/25 px-4 py-3">
          <div>
            <p className="text-xs font-medium text-porcelain">{copy.fullTank}</p>
            <p className="text-[11.5px] text-[#68707E]">{copy.fullTankHint}</p>
          </div>
          <Switch checked={fullTank} onCheckedChange={setFullTank} label={copy.fullTank} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
            <p className="text-[11.5px] uppercase tracking-[0.10em] text-[#68707E]">{copy.total}</p>
            <p className="font-num mt-1 text-lg text-porcelain">{formatEuroCents(total)}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
            <p className="text-[11.5px] uppercase tracking-[0.10em] text-[#68707E]">
              {copy.consumption}
            </p>
            <p className="font-num mt-1 text-lg text-porcelain">
              {preview ? `${preview.toFixed(1)} L/100` : '—'}
            </p>
            {previousFull ? (
              <p className="mt-0.5 text-[11px] text-[#68707E]">
                {Math.round(Math.max(0, distance)).toLocaleString()} km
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
            {t.actions.cancel}
          </Button>
          <Button onClick={submit} disabled={!activeVehicle}>
            {copy.save}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
