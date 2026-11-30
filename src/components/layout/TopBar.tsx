import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { useAuth, useGarage } from '@/lib/store';
import { pendingAlerts, dueLabel } from '@/lib/maintenance';
import { cn } from '@/lib/utils';
import { VehicleSwitcher } from './VehicleSwitcher';
import type { CockpitTab } from './AppShell';

interface TopBarProps {
  onAddVehicle: () => void;
  onTabChange: (tab: CockpitTab) => void;
  onUpgrade: () => void;
}

export function TopBar({ onAddVehicle, onTabChange, onUpgrade }: TopBarProps) {
  const { t, serviceLabel } = useI18n();
  const { activeVehicle, mode, garage, isPremium, tier, setPreviewTier, syncStatus } = useGarage();
  const { user } = useAuth();
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alertsRef = useRef<HTMLButtonElement>(null);

  const alerts = activeVehicle
    ? pendingAlerts(activeVehicle, garage.maintenance.filter((log) => log.vehicle_id === activeVehicle.id))
    : [];

  useEffect(() => {
    if (!alertsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!alertsRef.current?.contains(event.target as Node)) setAlertsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [alertsOpen]);

  const initials = (user?.email ?? 'G').slice(0, 2).toUpperCase();
  const syncLabel =
    syncStatus === 'synced'
      ? 'Synced'
      : syncStatus === 'syncing'
        ? 'Syncing...'
        : syncStatus === 'offline'
          ? 'Offline'
          : 'Local';

  return (
    <header className="fixed inset-x-0 top-0 z-[95] border-b border-white/[0.06] bg-[#08090C]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-2 px-5 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="Infricar home"
            translate="no"
            className="focus-ring shrink-0 rounded-md font-display text-[13px] font-medium tracking-[0.24em] text-[#ECEEF2]"
          >
            INFRICAR
          </Link>
          <span className="hidden h-4 w-px bg-white/[0.08] sm:block" />
          <div className="hidden min-w-0 sm:block">
            <VehicleSwitcher onAddVehicle={onAddVehicle} />
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          {mode === 'live' ? (
            <div
              role="status"
              aria-live="polite"
              aria-label={`Live Sync: ${syncLabel}`}
              title={`Live Sync: ${syncLabel}`}
              className="flex h-7 items-center gap-1.5 rounded-full border border-white/[0.06] px-2.5"
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  syncStatus === 'synced'
                    ? 'bg-telemetry-emerald'
                    : syncStatus === 'syncing'
                      ? 'animate-pulse bg-[#949BA8]'
                      : 'bg-telemetry-amber',
                )}
              />
              <span className="hidden text-[10.5px] text-[#68707E] xl:inline">Live Sync</span>
              <span
                className={cn(
                  'text-[10.5px] font-medium',
                  syncStatus === 'synced'
                    ? 'text-telemetry-emerald/90'
                    : syncStatus === 'syncing'
                      ? 'text-[#949BA8]'
                      : 'text-telemetry-amber/90',
                )}
              >
                {syncLabel}
              </span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setAlertsOpen((value) => !value)}
            aria-label={`Alerts${alerts.length ? ` (${alerts.length})` : ''}`}
            aria-expanded={alertsOpen}
            className="focus-ring relative flex h-8 w-8 items-center justify-center rounded-full text-[#949BA8] transition-colors hover:bg-white/[0.05] hover:text-[#ECEEF2]"
            ref={alertsRef}
          >
            <Bell className="h-4 w-4" />
            {alerts.length ? (
              <span className="absolute right-1.5 top-2 h-1.5 w-1.5 rounded-full bg-telemetry-amber" />
            ) : null}
          </button>

          {mode === 'demo' ? (
            <div
              role="group"
              aria-label="Preview plan"
              className="flex h-7 items-center gap-0.5 rounded-full border border-white/[0.06] p-0.5"
            >
              <span className="hidden pl-2 pr-1 text-[10.5px] text-[#68707E] lg:inline">Preview</span>
              {(['premium', 'free'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={tier === value}
                  onClick={() => setPreviewTier(value)}
                  className={cn(
                    'focus-ring h-6 rounded-full px-2 text-[10.5px] font-medium transition-colors',
                    tier === value
                      ? 'bg-white/[0.08] text-[#ECEEF2]'
                      : 'text-[#68707E] hover:text-[#ECEEF2]',
                  )}
                >
                  {value === 'premium' ? 'Pro' : 'Free'}
                </button>
              ))}
            </div>
          ) : !isPremium ? (
            <button
              type="button"
              onClick={onUpgrade}
              className="focus-ring hidden h-7 items-center rounded-full border border-white/[0.08] px-3 text-[11px] font-medium text-[#ECEEF2] transition-colors hover:border-white/20 sm:flex"
            >
              {t.actions.goPro}
            </button>
          ) : (
            <span className="hidden rounded-full border border-white/[0.06] px-2.5 py-1 text-[10.5px] text-[#949BA8] sm:inline-flex">
              Pro
            </span>
          )}

          {mode === 'demo' ? (
            <Link
              to="/auth?mode=signup"
              aria-label="Create a free account"
              className="focus-ring flex h-7 items-center rounded-full bg-[#ECEEF2] px-3 text-[11px] font-semibold text-[#050507] transition-colors hover:bg-white"
            >
              {t.actions.startFree}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => onTabChange('account')}
              aria-label="Open account"
              className="focus-ring flex h-7 w-7 items-center justify-center rounded-full border border-white/[0.08] text-[10.5px] font-semibold text-[#ECEEF2]"
            >
              {initials}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 pb-2 sm:hidden">
        <VehicleSwitcher onAddVehicle={onAddVehicle} compact />
        {mode === 'live' && !isPremium ? (
          <button
            type="button"
            onClick={onUpgrade}
            className="text-[11px] font-medium text-[#ECEEF2]"
          >
            {t.actions.goPro}
          </button>
        ) : null}
      </div>

      <AnimatePresence>
        {alertsOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            onPointerDown={(event) => event.stopPropagation()}
            className="absolute right-5 top-full z-[110] mt-2 w-[300px] rounded-xl border border-white/[0.08] bg-[#0F1116] p-2 shadow-none sm:right-[max(28px,calc((100vw-1024px)/2+32px))] sm:w-[340px]"
          >
            <div className="flex items-center justify-between px-3 py-2">
              <p className="text-[11px] text-[#68707E]">Service alerts</p>
              <button
                type="button"
                onClick={() => {
                  onTabChange('maintenance');
                  setAlertsOpen(false);
                }}
                className="flex items-center gap-0.5 text-[11px] text-[#949BA8] transition-colors hover:text-[#ECEEF2]"
              >
                View all <ChevronRight className="h-3 w-3" />
              </button>
            </div>
            {alerts.length ? (
              alerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.rule.type}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-white/[0.04]"
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      alert.state === 'overdue' ? 'bg-telemetry-crimson' : 'bg-telemetry-amber',
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium text-[#ECEEF2]">
                      {serviceLabel(alert.rule.type)}
                    </p>
                    <p className="text-[11px] text-[#68707E]">{dueLabel(alert)}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-3 pb-3 pt-1">
                <p className="text-[12px] text-[#949BA8]">No service alerts. Everything is on schedule.</p>
              </div>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

