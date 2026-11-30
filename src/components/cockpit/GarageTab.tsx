import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Camera,
  Check,
  Disc3,
  Flame,
  Info,
  Lock,
  Maximize2,
  RotateCcw,
  Settings2,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  Wind,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { DocumentsVault } from '@/components/documents/DocumentsVault';
import { GarageFramingOverlay } from '@/components/garage/GarageFramingOverlay';
import { GarageRevealStage } from '@/components/garage/GarageRevealStage';
import { VehicleSettingsDialog } from '@/components/showroom/VehicleSettingsDialog';
import { VehicleDetailsDialog } from '@/components/vehicle/VehicleDetailsDialog';
import { InsuranceDrawer } from '@/components/showroom/InsuranceDrawer';
import { AmbientVideo } from '@/components/effects/AmbientVideo';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Tooltip } from '@/components/ui/tooltip';
import { compatibleParts } from '@/lib/catalog';
import { consentAllows, recordAffiliateClick } from '@/lib/consent';
import { estimateValue } from '@/lib/depreciation';
import { VEHICLE_PHOTO_ACCEPT } from '@/lib/fileSafety';
import { vehicleHealthScore } from '@/lib/maintenance';
import { ingestVehiclePhoto } from '@/lib/photoIngest';
import { usePhotoFraming } from '@/lib/photoFraming';
import { useAuth, useGarage } from '@/lib/store';
import type { PartCategory, TuningPart } from '@/lib/types';
import { cn, formatEuro } from '@/lib/utils';

interface GarageTabProps {
  onUpgrade: () => void;
}

const CATEGORY_META: {
  id: PartCategory;
  label: string;
  icon: typeof Disc3;
  description: string;
}[] = [
  { id: 'wheels', label: 'Forged wheels', icon: Disc3, description: 'Fitments matched to this exact car' },
  { id: 'spoiler', label: 'Rear aero', icon: Wind, description: 'Ducktail, swan-neck or roof extension' },
  { id: 'exhaust', label: 'Exhaust', icon: Flame, description: 'Quad titanium or dual carbon tips' },
  { id: 'bodykit', label: 'Bodykit', icon: Shield, description: 'Splitters, skirts and diffusers' },
];

export function GarageTab({ onUpgrade }: GarageTabProps) {
  const {
    activeVehicle,
    allParts,
    isPremium,
    togglePart,
    clearParts,
    maintenanceFor,
    setVehiclePhoto,
    resetVehiclePhoto,
    mode,
    syncStatus,
  } = useGarage();
  const { user } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [insuranceOpen, setInsuranceOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [framingOpen, setFramingOpen] = useState(false);
  const [framing, setFraming] = usePhotoFraming(activeVehicle?.id);

  const vehicle = activeVehicle;
  const compatible = useMemo(() => compatibleParts(allParts, vehicle), [allParts, vehicle]);
  const equippedIds = new Set(vehicle?.applied_parts.map((part) => part.part_id) ?? []);
  const buildCost = vehicle?.applied_parts.reduce((sum, part) => sum + part.price, 0) ?? 0;
  const logs = vehicle ? maintenanceFor(vehicle.id) : [];
  const health = vehicle ? vehicleHealthScore(vehicle, logs) : 0;
  const estimatedValue = vehicle ? estimateValue(vehicle) : 0;

  if (!vehicle) {
    return (
      <section className="rounded-2xl border border-white/[0.06] bg-[#0F1116] p-8 text-center">
        <Camera className="mx-auto h-5 w-5 text-[#68707E]" />
        <p className="mt-3 text-[13px] text-[#949BA8]">Add a vehicle to open its studio garage.</p>
      </section>
    );
  }

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      const result = await ingestVehiclePhoto({
        file,
        vehicleId: vehicle.id,
        userId: user?.id,
        live: mode === 'live',
      });
      setVehiclePhoto(vehicle.id, result.displayUrl, result.storagePath);
      // The photo lands untouched; framing is where it gets composed.
      setFramingOpen(true);
      toast({
        title: 'Photo added',
        description: 'Size and centre the car in the garage.',
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'Photo not accepted',
        description: error instanceof Error ? error.message : 'Choose another photo.',
        tone: 'warning',
      });
    } finally {
      setUploading(false);
    }
  };

  const equip = (part: TuningPart) => {
    const result = togglePart(vehicle.id, part);
    if (!result.ok) {
      toast({ title: 'Pro part', description: result.error, tone: 'warning' });
      onUpgrade();
      return;
    }
    toast({
      title: equippedIds.has(part.id) ? 'Part removed' : 'Part equipped',
      description: part.name,
      tone: 'success',
    });
  };

  const buy = (part: TuningPart) => {
    const tracked = recordAffiliateClick(part);
    toast({
      title: `Opening ${part.supplier_name}`,
      description: tracked
        ? '30-day affiliate attribution stored with your consent.'
        : 'Attribution is off until marketing cookies are accepted.',
      tone: 'info',
    });
  };

  return (
    <div className="space-y-8">
      <InsuranceDrawer open={insuranceOpen} onOpenChange={setInsuranceOpen} />
      <VehicleSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} vehicle={vehicle} />
      <VehicleDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} vehicle={vehicle} />

      <section className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]">
        <AmbientVideo
          src="/media/higgsfield/tuning-studio.mp4"
          poster="/media/higgsfield/tuning-studio-poster.jpg"
          opacity={0.4}
          scrim="left"
        />
        <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-end md:justify-between md:p-8">
          <div className="min-w-0">
            <p className="text-[12px] text-[#949BA8]">Garage</p>
            <h1
              translate="no"
              className="mt-2 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-3xl"
            >
              {vehicle.make} <span className="metal-text">{vehicle.model}</span>
            </h1>
            <p className="mt-2 text-[12.5px] leading-[1.65] text-[#949BA8]">
              {vehicle.year} · {vehicle.body_style} · {vehicle.engine} ·{' '}
              {vehicle.photo_url ? 'Your photo, studio framed' : 'Awaiting your photo'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              <Upload className="h-3.5 w-3.5" />
              {vehicle.photo_url ? 'Replace photo' : 'Upload photo'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setFramingOpen(true)}
              disabled={!vehicle.photo_url || uploading}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Adjust size
            </Button>
            <Button size="sm" variant="outline" onClick={() => setSettingsOpen(true)}>
              <Settings2 className="h-3.5 w-3.5" />
              Garage settings
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setInsuranceOpen(true)}>
              <ShieldCheck className="h-3.5 w-3.5" />
              Insurance
            </Button>
          </div>
        </div>
      </section>

      <input
        ref={fileRef}
        type="file"
        accept={VEHICLE_PHOTO_ACCEPT}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void uploadPhoto(file);
          event.target.value = '';
        }}
      />

      <div className="relative overflow-hidden">
        <GarageRevealStage
          mode="play"
          vehicle={vehicle}
          photoUrl={vehicle.photo_url}
          health={health}
          estimatedValue={estimatedValue}
          onUpload={() => fileRef.current?.click()}
        />

        {framingOpen && vehicle.photo_url ? (
          <GarageFramingOverlay
            photoUrl={vehicle.photo_url}
            vehicleLabel={`${vehicle.make} ${vehicle.model}`}
            initial={framing}
            onCancel={() => setFramingOpen(false)}
            onSave={(next) => {
              setFraming(next);
              setFramingOpen(false);
              toast({ title: 'Framing saved', description: 'Studio position updated.', tone: 'success' });
            }}
          />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 px-1">
        <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
          <Camera className="h-3.5 w-3.5" />
          Test with your own photo
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            resetVehiclePhoto(vehicle.id);
            toast({ title: 'Reset to the demo studio photo', tone: 'info' });
          }}
          disabled={!vehicle.photo_url}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to demo photo
        </Button>
        <span className="font-num text-[11.5px] text-[#68707E]">
          {vehicle.photo_url ? 'Owner photo live' : 'Silhouette'}
        </span>
      </div>

      <section className="border-t border-white/[0.06] pt-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[12px] text-[#949BA8]">Build summary</p>
            <p className="font-num mt-2 text-2xl text-porcelain">{formatEuro(buildCost)}</p>
            <p className="mt-1 text-[11.5px] text-[#68707E]">
              {vehicle.applied_parts.length} part{vehicle.applied_parts.length === 1 ? '' : 's'} selected
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setInsuranceOpen(true)}>
              <ShieldCheck className="h-3.5 w-3.5" />
              Compare cover
            </Button>
            {vehicle.applied_parts.length ? (
              <Tooltip label="Remove all parts">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => clearParts(vehicle.id)}
                  aria-label="Remove all parts"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </Tooltip>
            ) : null}
          </div>
        </div>

        <div className="mt-4 divide-y divide-white/[0.06] border-t border-white/[0.06]">
          {vehicle.applied_parts.length ? (
            vehicle.applied_parts.map((part) => (
              <div key={part.part_id} className="flex items-center justify-between gap-2 py-3">
                <span className="truncate text-[11.5px] text-[#949BA8]">{part.name}</span>
                <span className="font-num shrink-0 text-[11.5px] text-porcelain">
                  {formatEuro(part.price)}
                </span>
              </div>
            ))
          ) : (
            <p className="py-5 text-[11.5px] text-[#68707E]">
              Nothing selected yet. Recommendations below are filtered to this exact car.
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
            <Camera className="h-3.5 w-3.5" />
            {vehicle.photo_url ? 'Replace car photo' : 'Upload your car photo'}
          </Button>
          {vehicle.photo_url ? (
            <Button size="sm" variant="ghost" onClick={() => setVehiclePhoto(vehicle.id, '')}>
              <Trash2 className="h-3.5 w-3.5" />
              Remove photo
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => setDetailsOpen(true)}>
            <Settings2 className="h-3.5 w-3.5" />
            Edit details
          </Button>
        </div>

        <p className="mt-3 text-[11.5px] leading-[1.65] text-[#68707E]">
          Affiliate links open partner stores. Attribution cookies are only set with marketing consent.
        </p>
      </section>

      <DocumentsVault vehicle={vehicle} />

      <div className="space-y-8">
        {CATEGORY_META.map((category) => {
          const parts = compatible.filter((part) => part.category === category.id);
          const locked = !isPremium && category.id !== 'wheels';
          return (
            <section key={category.id} className="border-t border-white/[0.06] pt-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <category.icon className="h-4 w-4 text-[#68707E]" />
                  <div>
                    <p className="text-[12.5px] font-medium text-porcelain">{category.label}</p>
                    <p className="mt-0.5 text-[11.5px] text-[#68707E]">{category.description}</p>
                  </div>
                </div>
                <span className="flex items-center gap-1 text-[11px] text-[#68707E]">
                  {locked ? (
                    <>
                      <Lock className="h-3 w-3" /> Pro
                    </>
                  ) : (
                    `${parts.length} compatible`
                  )}
                </span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence initial={false}>
                  {parts.length ? (
                    parts.map((part) => {
                      const equipped = equippedIds.has(part.id);
                      return (
                        <motion.div
                          key={part.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={cn(
                            'group relative flex flex-col justify-between rounded-xl border p-3.5 transition-colors',
                            equipped
                              ? 'border-white/20 bg-white/[0.04]'
                              : 'border-white/[0.06] hover:border-white/15',
                          )}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[11.5px] font-medium leading-tight text-porcelain">
                                {part.name}
                              </p>
                              {equipped ? (
                                <Check className="h-3 w-3 shrink-0 text-[#ECEEF2]" />
                              ) : null}
                            </div>
                            <p className="mt-1 text-[11px] text-[#68707E]">{part.supplier_name}</p>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="font-num text-[12px] text-silver">{formatEuro(part.price)}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => (locked ? onUpgrade() : equip(part))}
                                className={cn(
                                  'focus-ring rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors',
                                  locked
                                    ? 'border border-white/15 text-[#ECEEF2]'
                                    : equipped
                                      ? 'bg-porcelain text-obsidian'
                                      : 'border border-white/15 text-porcelain hover:border-white/30',
                                )}
                              >
                                {locked ? 'Unlock' : equipped ? 'Remove' : 'Select'}
                              </button>
                              <a
                                href={part.affiliate_url}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                onClick={() => buy(part)}
                                className="focus-ring flex items-center gap-0.5 rounded-full px-1.5 py-1 text-[11.5px] text-[#949BA8] hover:text-[#ECEEF2] hover:underline"
                                aria-label={`Buy ${part.name} at ${part.supplier_name}`}
                              >
                                Buy
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </a>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  ) : (
                    <p className="col-span-full py-4 text-[11.5px] text-[#68707E]">
                      No {category.label.toLowerCase()} catalogued for this exact make, model and year.
                    </p>
                  )}
                </AnimatePresence>
              </div>
            </section>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-[11.5px] text-[#68707E]">
        <span className="flex items-center gap-1">
          <Info className="h-3 w-3" />
          Photo framing, reflection and telemetry follow the active vehicle.
        </span>
        <span className="flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" />
          {mode === 'demo'
            ? 'Demo garage is separate from production data.'
            : syncStatus === 'synced'
              ? 'Synced to your account.'
              : syncStatus === 'syncing'
                ? 'Syncing your garage…'
                : 'Offline. Showing the last synced garage.'}
        </span>
        <span className="flex items-center gap-1">
          <Check className="h-3 w-3" />
          Marketing cookies: {consentAllows('marketing') ? 'accepted' : 'not accepted'}
        </span>
      </div>
    </div>
  );
}
