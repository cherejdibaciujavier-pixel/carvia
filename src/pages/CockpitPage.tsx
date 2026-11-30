import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppShell, type CockpitTab, NAV_ITEMS } from '@/components/layout/AppShell';
import { TopBar } from '@/components/layout/TopBar';
import { OverviewTab } from '@/components/cockpit/OverviewTab';
import { MaintenanceTab } from '@/components/cockpit/MaintenanceTab';
import { FuelTripsTab } from '@/components/cockpit/FuelTripsTab';
import { GarageTab } from '@/components/cockpit/GarageTab';
import { AccountTab } from '@/components/cockpit/AccountTab';
import { AddVehicleDialog } from '@/components/vehicle/AddVehicleDialog';
import { MaintenanceDialog } from '@/components/maintenance/MaintenanceDialog';
import { FuelDialog } from '@/components/fuel/FuelDialog';
import { StationPrompt } from '@/components/fuel/StationPrompt';
import { MileageDialog } from '@/components/vehicle/MileageDialog';
import { VehicleDetailsDialog } from '@/components/vehicle/VehicleDetailsDialog';
import { useUpgrade } from '@/components/billing/UpgradeModal';
import { useToast } from '@/components/ui/toast';
import { CockpitSkeleton } from '@/components/system/CockpitSkeleton';
import { FirstVehicleOnboarding } from '@/components/onboarding/FirstVehicleOnboarding';
import { useI18n } from '@/i18n';
import { useAuth, useGarage } from '@/lib/store';
import { SERVICE_INTERVALS, dueLabel, pendingAlerts } from '@/lib/maintenance';
import { useGpsTelemetry } from '@/lib/telemetry';
import { showLocalNotification } from '@/lib/notifications';
import type { Coords, FuelStation } from '@/lib/fuel';

const VALID_TABS = new Set<CockpitTab>(NAV_ITEMS.map((item) => item.id));

export function CockpitPage() {
  const {
    mode,
    loading,
    activeVehicle,
    isPremium,
    entitlements,
    garage,
    registerDetectedTrip,
    maintenanceFor,
  } = useGarage();
  const { openUpgrade } = useUpgrade();
  const { toast } = useToast();
  const { user, profile, updateCookiePreferences } = useAuth();
  const { locale } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const queryTab = (rawTab === 'studio' ? 'garage' : rawTab) as CockpitTab | null;
  const [tab, setTab] = useState<CockpitTab>(
    queryTab && VALID_TABS.has(queryTab) ? queryTab : 'overview',
  );

  const [addOpen, setAddOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [serviceType, setServiceType] = useState<string>(SERVICE_INTERVALS[0].type);
  const [fuelOpen, setFuelOpen] = useState(false);
  const [fuelStation, setFuelStation] = useState<string | undefined>(undefined);
  const [fuelCoords, setFuelCoords] = useState<Coords | null>(null);
  const [mileageOpen, setMileageOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const [gpsEnabled, setGpsEnabled] = useState(
    () => typeof window !== 'undefined' && window.localStorage.getItem('carvia.gps.enabled') === '1',
  );
  const [station, setStation] = useState<FuelStation | null>(null);

  useEffect(() => {
    window.localStorage.setItem('carvia.gps.enabled', gpsEnabled ? '1' : '0');
  }, [gpsEnabled]);

  // The chosen language follows the account across devices.
  useEffect(() => {
    if (!profile) return;
    const current = profile.cookie_preferences;
    if (current?.locale === locale) return;
    void updateCookiePreferences({
      necessary: true,
      analytics: current?.analytics ?? false,
      marketing: current?.marketing ?? false,
      updated_at: new Date().toISOString(),
      locale,
    });
  }, [locale, profile, updateCookiePreferences]);

  const onboardingKey = user ? `carvia.onboarding.v1.${user.id}` : null;

  useEffect(() => {
    if (mode !== 'live' || loading || !user || !onboardingKey) return;
    if (garage.vehicles.length > 0) return;
    if (window.localStorage.getItem(onboardingKey) === '1') return;
    setOnboardingOpen(true);
  }, [garage.vehicles.length, loading, mode, onboardingKey, user]);

  const handleOnboardingOpenChange = (next: boolean) => {
    setOnboardingOpen(next);
    if (!next && onboardingKey) window.localStorage.setItem(onboardingKey, '1');
  };

  useEffect(() => {
    const raw = searchParams.get('tab');
    const next = (raw === 'studio' ? 'garage' : raw) as CockpitTab | null;
    if (next && VALID_TABS.has(next) && next !== tab) setTab(next);
    // Only react to external URL changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (!activeVehicle) return;
    const alerts = pendingAlerts(activeVehicle, maintenanceFor(activeVehicle.id));
    if (!alerts.length) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const key = `carvia.alerted.${activeVehicle.id}.${new Date().toISOString().slice(0, 10)}`;
    if (window.localStorage.getItem(key)) return;
    showLocalNotification(
      'Infricar service alert',
      `${alerts[0].rule.type} · ${dueLabel(alerts[0])}`,
    );
    window.localStorage.setItem(key, '1');
  }, [activeVehicle, maintenanceFor]);

  const telemetry = useGpsTelemetry({
    enabled: gpsEnabled && isPremium && Boolean(activeVehicle?.id),
    onTripDetected: (trip) => {
      if (!activeVehicle?.id) return;
      const result = registerDetectedTrip(activeVehicle.id, trip.distanceKm);
      if (!result.ok) return;
      showLocalNotification(
        'Trip detected',
        `+${trip.distanceKm.toFixed(1)} km. Confirm to add it to the odometer.`,
      );
      toast({
        title: 'Trip detected',
        description: `+${trip.distanceKm.toFixed(1)} km. Confirm it in Fuel & Trips.`,
        tone: 'info',
      });
    },
    onStationDetected: (detected) => {
      setStation(detected);
      showLocalNotification(
        'Fuel station nearby',
        `${detected.name} · ${detected.distanceM} m away. Log the refuel?`,
      );
    },
  });

  const openFuel = (detected?: FuelStation) => {
    setFuelStation(detected?.name);
    setFuelCoords(detected?.coords ?? null);
    setFuelOpen(true);
    if (detected) {
      setStation(null);
      telemetry.resetStationPrompt();
    }
  };

  const changeTab = (next: CockpitTab) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  const openService = (type?: string) => {
    setServiceType(type ?? SERVICE_INTERVALS[0].type);
    setServiceOpen(true);
  };

  const handleGpsChange = (next: boolean) => {
    if (!isPremium) {
      openUpgrade('generic');
      return;
    }
    setGpsEnabled(next);
  };

  /** Free users never see the vehicle form once their single slot is used. */
  const requestAddVehicle = () => {
    if (garage.vehicles.length >= entitlements.maxVehicles) {
      openUpgrade('vehicles');
      return;
    }
    setAddOpen(true);
  };

  const header = (
    <TopBar
      onAddVehicle={requestAddVehicle}
      onTabChange={changeTab}
      onUpgrade={() => openUpgrade('generic')}
    />
  );

  return (
    <>
      <AppShell tab={tab} onTabChange={changeTab} header={header}>
        {station ? (
          <StationPrompt
            station={station}
            onLog={() => openFuel(station)}
            onDismiss={() => {
              setStation(null);
              telemetry.resetStationPrompt();
            }}
          />
        ) : null}

        {loading ? (
          <CockpitSkeleton />
        ) : (
          <>
            {tab === 'overview' ? (
              <OverviewTab
                onAddVehicle={requestAddVehicle}
                onLogService={() => openService()}
                onLogFuel={() => openFuel()}
                onUpdateMileage={() => setMileageOpen(true)}
                onOpenStudio={() => changeTab('garage')}
                onOpenMaintenance={() => changeTab('maintenance')}
                onSetPurchasePrice={() => setDetailsOpen(true)}
              />
            ) : null}
            {tab === 'maintenance' ? <MaintenanceTab onLogService={openService} /> : null}
            {tab === 'fuel' ? (
              <FuelTripsTab
                gpsEnabled={gpsEnabled}
                onGpsChange={handleGpsChange}
                telemetry={telemetry}
                onLogFuel={() => openFuel()}
              />
            ) : null}
            {tab === 'garage' ? <GarageTab onUpgrade={() => openUpgrade('generic')} /> : null}
            {tab === 'account' ? (
              <AccountTab
                onAddVehicle={requestAddVehicle}
                onUpgrade={() => openUpgrade('generic')}
              />
            ) : null}
          </>
        )}
      </AppShell>

      <AddVehicleDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onUpgrade={() => openUpgrade('vehicles')}
      />
      <MaintenanceDialog
        open={serviceOpen}
        onOpenChange={setServiceOpen}
        initialService={serviceType}
      />
      <FuelDialog
        open={fuelOpen}
        onOpenChange={setFuelOpen}
        station={fuelStation}
        coords={fuelCoords}
      />
      <MileageDialog open={mileageOpen} onOpenChange={setMileageOpen} />
      {activeVehicle ? (
        <VehicleDetailsDialog
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          vehicle={activeVehicle}
        />
      ) : null}
      <FirstVehicleOnboarding open={onboardingOpen} onOpenChange={handleOnboardingOpenChange} />
    </>
  );
}
