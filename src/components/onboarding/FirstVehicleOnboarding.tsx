import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, RotateCcw, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { currencyAffix, formatNumber } from '@/i18n/format';
import { useI18n } from '@/i18n';
import { inferBodyStyle } from '@/lib/bodyStyle';
import { writeFraming } from '@/lib/photoFraming';
import { supabase } from '@/lib/supabase';
import { useAuth, useGarage } from '@/lib/store';
import { prepareVehiclePhoto, uploadVehiclePhoto } from '@/lib/vehiclePhoto';
import { clamp, cn } from '@/lib/utils';

interface FirstVehicleOnboardingProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = 1 | 2 | 3;

interface StagedPhoto {
  blob: Blob;
  previewUrl: string;
  dataUrl: string;
  fileName: string;
}

const FRAME_MIN = 0.8;
const FRAME_MAX = 1.8;
const OFFSET_LIMIT = 0.25;
const round = (value: number) => Math.round(value * 1000) / 1000;

export function FirstVehicleOnboarding({ open, onOpenChange }: FirstVehicleOnboardingProps) {
  const { addVehicle, setVehiclePhoto } = useGarage();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const affix = currencyAffix();

  const [step, setStep] = useState<Step>(1);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [mileage, setMileage] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseMileage, setPurchaseMileage] = useState('');
  const [photo, setPhoto] = useState<StagedPhoto | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ distance: number; scale: number } | null>(null);
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setMake('');
    setModel('');
    setYear('');
    setMileage('');
    setPurchasePrice('');
    setPurchaseMileage('');
    setPhoto(null);
    setPhotoBusy(false);
    setSubmitting(false);
    setError(null);
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
    setDragActive(false);
  }, [open]);

  const resetFrame = () => {
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const choosePhoto = async (file: File | undefined) => {
    if (!file || photoBusy) return;
    setPhotoBusy(true);
    setError(null);
    try {
      const prepared = await prepareVehiclePhoto(file);
      setPhoto((current) => {
        if (current?.previewUrl.startsWith('blob:')) URL.revokeObjectURL(current.previewUrl);
        return prepared;
      });
      resetFrame();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Choose another photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    if (photo?.previewUrl.startsWith('blob:')) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
    resetFrame();
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!photo) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* synthetic pointers do not always expose capture */
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      drag.current = { x: event.clientX, y: event.clientY, offsetX, offsetY };
      setDragActive(true);
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale };
      drag.current = null;
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!photo || !pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size >= 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      setScale(round(clamp(gesture.current.scale * (distance / gesture.current.distance), FRAME_MIN, FRAME_MAX)));
      return;
    }

    const active = drag.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!active || !rect) return;
    setOffsetX(
      round(clamp(active.offsetX + (event.clientX - active.x) / Math.max(rect.width, 1), -OFFSET_LIMIT, OFFSET_LIMIT)),
    );
    setOffsetY(
      round(clamp(active.offsetY + (event.clientY - active.y) / Math.max(rect.height, 1), -OFFSET_LIMIT, OFFSET_LIMIT)),
    );
  };

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) gesture.current = null;
    if (pointers.current.size === 0) {
      drag.current = null;
      setDragActive(false);
    }
  };

  const validateBasics = () => {
    const makeValue = make.trim();
    const modelValue = model.trim();
    const yearValue = Number(year);
    const mileageValue = Number(mileage);
    if (!makeValue || !modelValue) {
      setError('Enter the make and model of your car.');
      return false;
    }
    if (
      !Number.isFinite(yearValue) ||
      yearValue < 1950 ||
      yearValue > new Date().getFullYear() + 1
    ) {
      setError('Enter a model year between 1950 and next year.');
      return false;
    }
    if (!Number.isFinite(mileageValue) || mileageValue < 0 || mileageValue > 2_000_000) {
      setError('Enter a realistic current odometer reading.');
      return false;
    }
    const priceValue = purchasePrice.trim() === '' ? 0 : Number(purchasePrice);
    if (!Number.isFinite(priceValue) || priceValue < 0 || priceValue > 5_000_000) {
      setError('Enter a purchase price, or leave it empty.');
      return false;
    }
    const purchaseKm = purchaseMileage.trim() === '' ? mileageValue : Number(purchaseMileage);
    if (!Number.isFinite(purchaseKm) || purchaseKm < 0) {
      setError('Enter the odometer reading at purchase, or leave it empty.');
      return false;
    }
    if (purchaseKm > mileageValue) {
      setError('The odometer at purchase cannot exceed the current odometer.');
      return false;
    }
    return true;
  };

  const continueFromBasics = () => {
    setError(null);
    if (!validateBasics()) return;
    setStep(2);
  };

  const saveVehicle = async (withPhoto: boolean) => {
    if (submitting) return;
    setError(null);
    if (!validateBasics()) {
      setStep(1);
      return;
    }

    const makeValue = make.trim();
    const modelValue = model.trim();
    const yearValue = Number(year);
    const mileageValue = Math.round(Number(mileage));
    const priceValue = purchasePrice.trim() === '' ? 0 : Math.round(Number(purchasePrice));
    // Blank means the car joined the garage at today's odometer: 0 km driven since.
    const purchaseKm =
      purchaseMileage.trim() === '' ? mileageValue : Math.round(Number(purchaseMileage));

    setSubmitting(true);
    try {
      const result = addVehicle({
        make: makeValue,
        model: modelValue,
        year: yearValue,
        generation: String(yearValue),
        engine: 'Engine not specified',
        body_style: inferBodyStyle(`${makeValue} ${modelValue}`),
        current_mileage: mileageValue,
        // Only what the owner typed. A blank price stays 0 so the Overview asks
        // for one instead of showing a value built on a guess.
        purchase_price: priceValue,
        purchase_mileage: purchaseKm,
        depreciation_rate_per_km: 0.12,
        paint_color: '#0C0D10',
        paint_finish: 'Gloss Metallic',
        photo_url: '',
        catalog_id: null,
      });

      if (!result.ok || !result.vehicle) {
        setError(result.error ?? 'The vehicle could not be added.');
        return;
      }

      writeFraming(result.vehicle.id, { scale, offsetX, offsetY, positionY: 50 });

      if (withPhoto && photo && user) {
        if (supabase) {
          const upload = await uploadVehiclePhoto(user.id, result.vehicle.id, photo.blob);
          if (upload.url) {
            setVehiclePhoto(result.vehicle.id, upload.url, upload.path);
          } else {
            toast({
              title: 'Car added, photo not saved',
              description: upload.error ?? 'You can add the photo from Garage settings.',
              tone: 'warning',
            });
          }
        } else {
          setVehiclePhoto(result.vehicle.id, photo.dataUrl);
        }
      }

      toast({
        title: 'Your garage is ready',
        description: `${makeValue} ${modelValue} is now in your cockpit.`,
        tone: 'success',
      });
      setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  const title = step === 1 ? 'Start with the car.' : step === 2 ? 'Make it yours.' : 'You are ready.';
  const description =
    step === 1
      ? 'Four details are enough to calibrate the cockpit.'
      : step === 2
        ? 'Add one photo, or leave it for later.'
        : 'Your Overview is calibrated around your car.';

  const footer =
    step === 1 ? (
      <Button onClick={continueFromBasics}>
        Continue
      </Button>
    ) : step === 2 ? (
      <>
        <Button variant="ghost" onClick={() => setStep(1)} disabled={submitting}>
          Back
        </Button>
        <Button
          onClick={() => void saveVehicle(true)}
          disabled={!photo || submitting || photoBusy}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Preparing
            </>
          ) : (
            'Continue'
          )}
        </Button>
      </>
    ) : (
      <Button onClick={() => onOpenChange(false)}>Open my overview</Button>
    );

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={footer}
      className="sm:max-w-xl"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <span className="font-num text-[11.5px] tracking-[0.08em] text-[#68707E]">{step} / 3</span>
        <div className="flex gap-1.5" aria-hidden>
          {[1, 2, 3].map((item) => (
            <span
              key={item}
              className={cn(
                'h-1 rounded-full transition-colors duration-300',
                item === step ? 'w-8 bg-[#ECEEF2]' : 'w-4 bg-white/[0.12]',
              )}
            />
          ))}
        </div>
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="onboarding-make">Make</Label>
              <Input
                id="onboarding-make"
                data-autofocus
                autoComplete="off"
                placeholder="Audi"
                value={make}
                onChange={(event) => {
                  setMake(event.target.value);
                  setError(null);
                }}
              />
            </div>
            <div>
              <Label htmlFor="onboarding-model">Model</Label>
              <Input
                id="onboarding-model"
                autoComplete="off"
                placeholder="A3 Sedan"
                value={model}
                onChange={(event) => {
                  setModel(event.target.value);
                  setError(null);
                }}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="onboarding-year">Year</Label>
              <Input
                id="onboarding-year"
                type="number"
                inputMode="numeric"
                min="1950"
                max={new Date().getFullYear() + 1}
                placeholder="2021"
                value={year}
                onChange={(event) => {
                  setYear(event.target.value);
                  setError(null);
                }}
              />
            </div>
            <div>
              <Label htmlFor="onboarding-mileage">Current odometer (km)</Label>
              <Input
                id="onboarding-mileage"
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="114380"
                value={mileage}
                onChange={(event) => {
                  setMileage(event.target.value);
                  setError(null);
                }}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="onboarding-price">{t.purchase.price}</Label>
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
                  id="onboarding-price"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  placeholder={formatNumber(14500)}
                  className={affix.before ? 'pl-9' : 'pr-9'}
                  value={purchasePrice}
                  onChange={(event) => {
                    setPurchasePrice(event.target.value);
                    setError(null);
                  }}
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
              <Label htmlFor="onboarding-purchase-mileage">{t.purchase.mileage}</Label>
              <Input
                id="onboarding-purchase-mileage"
                type="number"
                inputMode="numeric"
                min="0"
                placeholder={mileage.trim() === '' ? formatNumber(98000) : formatNumber(Number(mileage))}
                value={purchaseMileage}
                onChange={(event) => {
                  setPurchaseMileage(event.target.value);
                  setError(null);
                }}
              />
              <p className="mt-1.5 text-[10.5px] leading-snug text-[#68707E]">
                {t.purchase.mileageHint}
              </p>
            </div>
          </div>
          <p className="text-[11.5px] leading-relaxed text-[#68707E]">
            You can refine engine and paint later in Garage settings.
          </p>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => {
              void choosePhoto(event.target.files?.[0]);
              event.target.value = '';
            }}
          />

          {photo ? (
            <>
              <div
                ref={stageRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endPointer}
                onPointerCancel={endPointer}
                className="relative h-56 touch-none overflow-hidden rounded-2xl border border-white/[0.08] bg-black/50"
                style={{ cursor: dragActive ? 'grabbing' : 'grab' }}
              >
                <img
                  src={photo.previewUrl}
                  alt="Your car, ready to frame"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
                  style={{
                    transform: `translate(${offsetX * 100}%, ${offsetY * 100}%) scale(${scale})`,
                    filter: 'brightness(0.92) contrast(1.05)',
                  }}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
                <div className="pointer-events-none absolute inset-4 rounded-xl border border-white/15" />
                <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[11px] text-white/65">
                  Drag to centre. Pinch or scroll to size.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                  <Upload className="h-3 w-3" />
                  Replace
                </Button>
                <Button size="sm" variant="ghost" onClick={removePhoto}>
                  <RotateCcw className="h-3 w-3" />
                  Remove
                </Button>
                <span className="ml-auto font-num text-[11.5px] text-[#68707E]">
                  {Math.round(scale * 100)}%
                </span>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={photoBusy}
              className="focus-ring flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/12 bg-black/25 px-4 py-9 text-center transition-colors hover:border-white/20 hover:bg-white/[0.03] disabled:opacity-60"
            >
              {photoBusy ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#949BA8]" />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                  <ImagePlus className="h-5 w-5 text-[#949BA8]" />
                </span>
              )}
              <span className="text-[12px] font-medium text-porcelain">
                {photoBusy ? 'Preparing photo' : 'Upload your car photo'}
              </span>
              <span className="max-w-xs text-[11.5px] leading-relaxed text-slate-500">
                A front three-quarter or clean side profile works best.
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void saveVehicle(false)}
            disabled={submitting || photoBusy}
            className="focus-ring text-[12px] text-[#949BA8] underline-offset-4 transition-colors hover:text-[#ECEEF2] hover:underline disabled:opacity-45"
          >
            Skip for now
          </button>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-black/25 p-5">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#68707E]">In your garage</p>
          <p className="mt-2 font-display text-2xl font-medium tracking-[-0.03em] text-porcelain">
            {make.trim()} {model.trim()}
          </p>
          <p className="mt-2 font-num text-[13px] text-[#949BA8]">
            {Number(mileage).toLocaleString('en-GB')}
            <span className="num-unit ml-1">km</span>
          </p>
          <p className="mt-4 text-[12px] leading-relaxed text-[#68707E]">
            Service intervals, value and fuel history now follow this car. Nothing else is needed.
          </p>
        </div>
      ) : null}

      {error ? (
        <p className="mt-4 rounded-xl border border-telemetry-crimson/25 bg-telemetry-crimson/10 px-3 py-2 text-xs text-telemetry-crimson">
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}
