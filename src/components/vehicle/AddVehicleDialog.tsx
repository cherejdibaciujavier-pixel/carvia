import { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { SegmentedTabs } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import {
  BODY_STYLES,
  CUSTOM_MAKE,
  MAKES,
  PAINT_SWATCHES,
  catalogEntry,
  enginesForGeneration,
  generationsForModel,
  modelsForMake,
  yearsForGeneration,
} from '@/lib/catalog';
import { inferBodyStyle } from '@/lib/bodyStyle';
import { VehiclePhotoPicker, type PhotoSelection } from '@/components/garage/VehiclePhotoPicker';
import { currencyAffix, formatNumber } from '@/i18n/format';
import { useI18n } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { useAuth, useGarage } from '@/lib/store';
import { uploadVehiclePhoto } from '@/lib/vehiclePhoto';
import type { BodyStyle, PaintFinish } from '@/lib/types';
import { cn } from '@/lib/utils';

interface AddVehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpgrade: () => void;
}

export function AddVehicleDialog({ open, onOpenChange, onUpgrade }: AddVehicleDialogProps) {
  const { addVehicle, setVehiclePhoto, mode } = useGarage();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const affix = currencyAffix();

  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [generation, setGeneration] = useState('');
  const [year, setYear] = useState('');
  const [engine, setEngine] = useState('');
  const [customMake, setCustomMake] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [customYear, setCustomYear] = useState('2022');
  const [customEngine, setCustomEngine] = useState('');
  const [bodyStyle, setBodyStyle] = useState<BodyStyle>('sedan');
  const [bodyTouched, setBodyTouched] = useState(false);
  const [mileage, setMileage] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseMileage, setPurchaseMileage] = useState('');
  const [rate, setRate] = useState('0.3');
  const [paintColor, setPaintColor] = useState(PAINT_SWATCHES[0].hex);
  const [paintFinish, setPaintFinish] = useState<PaintFinish>('Gloss Metallic');
  const [photo, setPhoto] = useState<PhotoSelection | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMake('');
    setModel('');
    setGeneration('');
    setYear('');
    setEngine('');
    setCustomMake('');
    setCustomModel('');
    setCustomYear('2022');
    setCustomEngine('');
    setBodyStyle('sedan');
    setBodyTouched(false);
    setMileage('');
    setPurchasePrice('');
    setPurchaseMileage('');
    setRate('0.3');
    setPaintColor(PAINT_SWATCHES[0].hex);
    setPaintFinish('Gloss Metallic');
    setPhoto(null);
    setSubmitting(false);
    setAdvanced(false);
    setError(null);
  }, [open]);

  const custom = make === CUSTOM_MAKE;
  const models = useMemo(() => (make && !custom ? modelsForMake(make) : []), [make, custom]);
  const generations = useMemo(
    () => (make && model && !custom ? generationsForModel(make, model) : []),
    [make, model, custom],
  );
  const years = useMemo(
    () => (make && model && generation && !custom ? yearsForGeneration(make, model, generation) : []),
    [make, model, generation, custom],
  );
  const engines = useMemo(
    () =>
      make && model && generation && year && !custom
        ? enginesForGeneration(make, model, generation, Number(year))
        : [],
    [make, model, generation, year, custom],
  );
  const entry = useMemo(
    () =>
      make && model && year && engine && !custom
        ? catalogEntry(make, model, Number(year), engine)
        : null,
    [make, model, year, engine, custom],
  );

  const resetBelowMake = () => {
    setModel('');
    setGeneration('');
    setYear('');
    setEngine('');
  };

  const handleMake = (value: string) => {
    setMake(value);
    resetBelowMake();
    setBodyTouched(false);
    setBodyStyle('sedan');
    setRate('0.3');
    if (value !== CUSTOM_MAKE) {
      setCustomMake('');
      setCustomModel('');
      setCustomEngine('');
    }
  };
  const handleModel = (value: string) => {
    setModel(value);
    setGeneration('');
    setYear('');
    setEngine('');
  };
  const handleGeneration = (value: string) => {
    setGeneration(value);
    setYear('');
    setEngine('');
  };
  const handleYear = (value: string) => {
    setYear(value);
    setEngine('');
  };
  const handleEngine = (value: string) => {
    setEngine(value);
    const match = catalogEntry(make, model, Number(year), value);
    if (match) {
      setBodyStyle(match.body_style);
      setRate(String(match.base_depreciation_rate_per_km));
      setBodyTouched(false);
    }
  };

  const handleCustomModel = (value: string) => {
    setCustomModel(value);
    if (!bodyTouched) {
      setBodyStyle(inferBodyStyle(`${customMake} ${value}`));
    }
  };

  const submit = async () => {
    setError(null);
    if (submitting) return;
    const resolvedMake = custom ? customMake.trim() : make;
    const resolvedModel = custom ? customModel.trim() : model;
    const resolvedYear = custom ? Number(customYear) : Number(year);
    const resolvedEngine = custom ? customEngine.trim() : engine;

    if (!resolvedMake || !resolvedModel || !resolvedYear || !resolvedEngine) {
      setError(
        custom
          ? 'Enter the make, model, year and engine for your custom car.'
          : 'Select make, model, generation, year and engine to continue.',
      );
      return;
    }
    if (
      !Number.isFinite(resolvedYear) ||
      resolvedYear < 1950 ||
      resolvedYear > new Date().getFullYear() + 1
    ) {
      setError('Enter a manufacturing year between 1950 and next year.');
      return;
    }

    const currentMileage = Number(mileage);
    const price = purchasePrice.trim() === '' ? 0 : Number(purchasePrice);
    // Blank mileage at purchase means you bought it today, at today's odometer.
    const purchaseKm = purchaseMileage.trim() === '' ? currentMileage : Number(purchaseMileage);
    const depreciation = Number(rate);

    if (!Number.isFinite(currentMileage) || currentMileage < 0) {
      setError('Enter the current odometer reading.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a purchase price, or leave it empty.');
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
    if (!Number.isFinite(depreciation) || depreciation <= 0) {
      setError('Depreciation rate must be greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const liveUpload = mode === 'live' && Boolean(supabase && user);
      const result = addVehicle({
        make: resolvedMake,
        model: resolvedModel,
        year: resolvedYear,
        generation: custom ? `${resolvedYear} custom` : generation,
        engine: resolvedEngine,
        body_style: bodyStyle,
        current_mileage: Math.round(currentMileage),
        purchase_price: Math.round(price),
        purchase_mileage: Math.round(purchaseKm),
        depreciation_rate_per_km: depreciation,
        paint_color: paintColor,
        paint_finish: paintFinish,
        // Demo/local builds keep the resized data URL; cloud builds upload it
        // immediately after the vehicle row exists.
        photo_url: liveUpload || mode === 'live' ? '' : photo?.dataUrl ?? '',
        catalog_id: entry?.id ?? null,
      });

      if (!result.ok) {
        toast({ title: 'Vehicle not added', description: result.error, tone: 'warning' });
        if (result.code === 'FREE_LIMIT') {
          onOpenChange(false);
          onUpgrade();
        }
        return;
      }

      if (liveUpload && result.vehicle && photo && user) {
        const upload = await uploadVehiclePhoto(user.id, result.vehicle.id, photo.blob);
        if (upload.url) {
          const { error: attachError } = await supabase!
            .from('vehicles')
            .update({ photo_url: upload.url, photo_path: upload.path ?? null })
            .eq('id', result.vehicle.id);
          if (attachError) {
            toast({
              title: 'Car added, photo not attached',
              description: attachError.message,
              tone: 'warning',
            });
            onOpenChange(false);
            return;
          } else {
            setVehiclePhoto(result.vehicle.id, upload.url, upload.path);
          }
        } else {
          toast({
            title: 'Car added, photo not saved',
            description: upload.error ?? 'You can retry from Garage settings.',
            tone: 'warning',
          });
        }
      }

      toast({
        title: `${resolvedMake} ${resolvedModel} added`,
        description: photo
          ? 'Your photo is ready for the cinematic garage reveal.'
          : 'Open the Garage to upload the first photo of this car.',
        tone: 'success',
      });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add a vehicle"
      description="Pick your exact car, then add a real photo for the cinematic garage reveal."
      className="sm:max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="make">Make</Label>
            <Select
              id="make"
              value={make}
              onChange={(event) => handleMake(event.target.value)}
              placeholder="Select make"
              options={[
                { value: CUSTOM_MAKE, label: CUSTOM_MAKE },
                ...MAKES.map((value) => ({ value, label: value })),
              ]}
            />
          </div>

          {custom ? (
            <>
              <div>
                <Label htmlFor="custom-make">Your make</Label>
                <Input
                  id="custom-make"
                  placeholder="e.g. Rimac, Tesla, Lada"
                  value={customMake}
                  onChange={(event) => {
                    setCustomMake(event.target.value);
                    if (!bodyTouched) {
                      setBodyStyle(inferBodyStyle(`${event.target.value} ${customModel}`));
                    }
                  }}
                />
              </div>
              <div>
                <Label htmlFor="custom-model">Model</Label>
                <Input
                  id="custom-model"
                  placeholder="e.g. Nevera, Model 3, Niva"
                  value={customModel}
                  onChange={(event) => handleCustomModel(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="custom-year">Manufacturing year</Label>
                <Input
                  id="custom-year"
                  type="number"
                  min="1950"
                  max={new Date().getFullYear() + 1}
                  value={customYear}
                  onChange={(event) => setCustomYear(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="custom-engine">Engine / drivetrain</Label>
                <Input
                  id="custom-engine"
                  placeholder="e.g. Dual-motor EV, 1.6 petrol"
                  value={customEngine}
                  onChange={(event) => setCustomEngine(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="custom-body">Body style</Label>
                <Select
                  id="custom-body"
                  value={bodyStyle}
                  onChange={(event) => {
                    setBodyStyle(event.target.value as BodyStyle);
                    setBodyTouched(true);
                  }}
                  options={BODY_STYLES.map((style) => ({ value: style.id, label: style.label }))}
                />
                <p className="mt-1 text-[11.5px] text-slate-500">
                  Auto-detected from the model name. Change it to pick the class GLB.
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <Label htmlFor="model">Model</Label>
                <Select
                  id="model"
                  value={model}
                  disabled={!make}
                  onChange={(event) => handleModel(event.target.value)}
                  placeholder={make ? 'Select model' : 'Choose a make first'}
                  options={models.map((value) => ({ value, label: value }))}
                />
              </div>
              <div>
                <Label htmlFor="generation">Generation / year range</Label>
                <Select
                  id="generation"
                  value={generation}
                  disabled={!model}
                  onChange={(event) => handleGeneration(event.target.value)}
                  placeholder={model ? 'Select generation' : 'Choose a model first'}
                  options={generations.map((item) => ({ value: item.id, label: item.label }))}
                />
              </div>
              <div>
                <Label htmlFor="year">Manufacturing year</Label>
                <Select
                  id="year"
                  value={year}
                  disabled={!generation}
                  onChange={(event) => handleYear(event.target.value)}
                  placeholder={generation ? 'Select year' : 'Choose a generation first'}
                  options={years.map((value) => ({ value: String(value), label: String(value) }))}
                />
              </div>
              <div>
                <Label htmlFor="engine">Engine</Label>
                <Select
                  id="engine"
                  value={engine}
                  disabled={!year}
                  onChange={(event) => handleEngine(event.target.value)}
                  placeholder={year ? 'Select engine' : 'Choose a year first'}
                  options={engines.map((item) => ({ value: item.engine, label: item.engine }))}
                />
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2">
          <span className="text-[11.5px] uppercase tracking-[0.10em] text-slate-500">Body</span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11.5px] text-[#949BA8]">
            {BODY_STYLES.find((style) => style.id === bodyStyle)?.label ?? bodyStyle}
          </span>
          <span className="text-[11.5px] text-slate-500">
            Used for part fitment and garage recommendations.
          </span>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-4">
          <VehiclePhotoPicker
            previewUrl={photo?.previewUrl}
            onSelect={setPhoto}
            label="Your car photo (optional)"
            hint="Front three-quarter or side profile. You can add or replace it later in Garage settings."
            compact
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="mileage">{t.purchase.currentMileage}</Label>
            <Input
              id="mileage"
              type="number"
              inputMode="numeric"
              placeholder="114380"
              value={mileage}
              onChange={(event) => setMileage(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="price">{t.purchase.price}</Label>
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
                id="price"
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
            <p className="mt-1.5 text-[10.5px] leading-snug text-[#68707E]">{t.purchase.hint}</p>
          </div>
          <div>
            <Label htmlFor="purchase-mileage">{t.purchase.mileage}</Label>
            <Input
              id="purchase-mileage"
              type="number"
              inputMode="numeric"
              min="0"
              placeholder={mileage.trim() === '' ? formatNumber(98000) : formatNumber(Number(mileage))}
              value={purchaseMileage}
              onChange={(event) => setPurchaseMileage(event.target.value)}
            />
            <p className="mt-1.5 text-[10.5px] leading-snug text-[#68707E]">
              {t.purchase.mileageHint}
            </p>
          </div>
        </div>

        <div>
          <Label>Paint</Label>
          <div className="flex flex-wrap gap-2.5">
            {PAINT_SWATCHES.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                title={swatch.name}
                aria-label={swatch.name}
                aria-pressed={paintColor === swatch.hex}
                onClick={() => setPaintColor(swatch.hex)}
                className={cn(
                  'focus-ring h-8 w-8 rounded-full border-2 transition-transform hover:scale-110',
                  paintColor === swatch.hex
                    ? 'border-[#ECEEF2]'
                    : 'border-white/15',
                )}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>
        </div>

        <div>
          <Label>Finish</Label>
          <SegmentedTabs
            items={[
              { id: 'Gloss Metallic' as PaintFinish, label: 'Gloss Metallic' },
              { id: 'Satin Matte' as PaintFinish, label: 'Satin Matte' },
              { id: 'Deep Pearl' as PaintFinish, label: 'Deep Pearl' },
            ]}
            value={paintFinish}
            onChange={setPaintFinish}
            layoutId="new-vehicle-finish"
            size="sm"
          />
        </div>

        <button
          type="button"
          onClick={() => setAdvanced((value) => !value)}
          className="text-[11.5px] text-[#949BA8] underline-offset-4 hover:underline"
        >
          {advanced ? 'Hide advanced overrides' : 'Manual overrides (body style, depreciation)'}
        </button>

        {advanced ? (
          <div className="grid gap-3 rounded-2xl border border-white/[0.07] bg-black/25 p-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="body-style">Body style</Label>
              <Select
                id="body-style"
                value={bodyStyle}
                onChange={(event) => {
                  setBodyStyle(event.target.value as BodyStyle);
                  setBodyTouched(true);
                }}
                options={BODY_STYLES.map((style) => ({ value: style.id, label: style.label }))}
              />
            </div>
            <div>
              <Label htmlFor="rate">Depreciation (€ / km)</Label>
              <Input
                id="rate"
                type="number"
                step="0.01"
                min="0.01"
                value={rate}
                onChange={(event) => setRate(event.target.value)}
              />
            </div>

          </div>
        ) : null}

        {error ? (
          <p className="rounded-xl border border-telemetry-crimson/25 bg-telemetry-crimson/10 px-3 py-2 text-xs text-telemetry-crimson">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={submitting}>
            {submitting ? 'Adding…' : 'Add to garage'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
