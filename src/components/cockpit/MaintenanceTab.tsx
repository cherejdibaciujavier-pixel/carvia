import { motion } from 'framer-motion';
import { Bell, CalendarClock, Check, Plus, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AmbientVideo } from '@/components/effects/AmbientVideo';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { useI18n } from '@/i18n';
import { enablePushNotifications, pushSupported } from '@/lib/notifications';
import { useAuth, useGarage } from '@/lib/store';
import {
  DUE_SOON_DAYS,
  DUE_SOON_KM,
  dueLabel,
  serviceStatuses,
  vehicleHealthScore,
} from '@/lib/maintenance';
import type { ServiceState } from '@/lib/maintenance';
import { formatDate, formatEuro, formatKm } from '@/lib/utils';

interface MaintenanceTabProps {
  onLogService: (serviceType?: string) => void;
}

const toneText: Record<ServiceState, string> = {
  healthy: 'text-telemetry-emerald/90',
  'due-soon': 'text-telemetry-amber/90',
  overdue: 'text-telemetry-crimson/90',
  baseline: 'text-[#949BA8]',
};

const labelFor: Record<ServiceState, string> = {
  healthy: 'Optimal',
  'due-soon': 'Due soon',
  overdue: 'Overdue',
  baseline: 'Needs baseline',
};

function HealthRing({ score }: { score: number }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const color = score >= 85 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444';
  return (
    <div className="relative h-[124px] w-[124px] shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-num text-2xl text-porcelain">{score}</span>
        <span className="mt-1 text-[10.5px] text-[#68707E]">health</span>
      </div>
    </div>
  );
}

export function MaintenanceTab({ onLogService }: MaintenanceTabProps) {
  const { activeVehicle, maintenanceFor } = useGarage();
  const { profile, setFcmToken } = useAuth();
  const { toast } = useToast();
  const [pushEnabled, setPushEnabled] = useState(() => profile?.fcm_token != null);
  const [pushPending, setPushPending] = useState(false);

  const logs = activeVehicle ? maintenanceFor(activeVehicle.id) : [];
  const statuses = useMemo(
    () => (activeVehicle ? serviceStatuses(activeVehicle, logs) : []),
    [activeVehicle, logs],
  );
  const { serviceLabel } = useI18n();
  const health = activeVehicle ? vehicleHealthScore(activeVehicle, logs) : 100;
  const sortedHistory = useMemo(
    () => [...logs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [logs],
  );
  const alerts = statuses.filter((status) => status.state === 'due-soon' || status.state === 'overdue');
  const sortedStatuses = [...statuses].sort((a, b) => a.remainingKm - b.remainingKm);
  const next = sortedStatuses[0];

  const enablePush = async () => {
    if (!pushSupported) {
      toast({
        title: 'Push not supported',
        description: 'This browser cannot receive notifications. Alerts stay in the cockpit.',
        tone: 'warning',
      });
      return;
    }
    setPushPending(true);
    const result = await enablePushNotifications();
    setPushPending(false);
    if (result.token) await setFcmToken(result.token);
    setPushEnabled(result.ok);
    toast({
      title: result.ok ? 'Alerts enabled' : 'Alerts unavailable',
      description: result.message,
      tone: result.ok ? 'success' : 'warning',
    });
  };

  if (!activeVehicle) {
    return (
      <section className="rounded-2xl border border-white/[0.06] bg-[#0F1116] p-8 text-center">
        <Wrench className="mx-auto h-5 w-5 text-[#68707E]" />
        <p className="mt-3 text-[13px] text-[#949BA8]">Add a vehicle to build its service schedule.</p>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <section className="relative min-h-[170px] overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]">
        <AmbientVideo
          src="/media/higgsfield/service-precision.mp4"
          poster="/media/higgsfield/service-precision-poster.jpg"
          opacity={0.4}
          scrim="left"
        />
        <div className="relative flex flex-col gap-7 p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#949BA8]">
              <span>{activeVehicle.make} {activeVehicle.model}</span>
              <span className="text-white/20">·</span>
              <span className="font-num">{formatKm(activeVehicle.current_mileage)}</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-3xl">
              Service schedule
            </h1>
            <div className="mt-5 flex items-baseline gap-2">
              <span className="font-num font-num-lg text-[46px] text-porcelain sm:text-[54px]">
                {health}
              </span>
              <span className="num-unit">/ 100</span>
              <span className={`ml-2 text-[11.5px] ${health >= 85 ? toneText.healthy : health >= 60 ? toneText['due-soon'] : toneText.overdue}`}>
                {health >= 85 ? 'All intervals optimal' : health >= 60 ? 'Attention needed' : 'Critical overdue'}
              </span>
            </div>
            <p className="mt-2 text-[12.5px] text-[#949BA8]">
              {next ? `Next: ${next.rule.short} · ${dueLabel(next)}` : 'No service intervals yet.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Button onClick={() => onLogService()} size="sm">
                <Plus className="h-3.5 w-3.5" />
                Log service
              </Button>
              <span className="text-[11.5px] text-[#68707E]">
                {alerts.length ? `${alerts.length} active alert${alerts.length === 1 ? '' : 's'}` : 'No active alerts'}
              </span>
            </div>
          </div>
          <div className="hidden self-start md:block md:self-center">
            <HealthRing score={health} />
          </div>
        </div>
      </section>

      <div className="grid gap-8 border-t border-white/[0.06] pt-8 lg:grid-cols-2 lg:gap-10">
        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[12px] text-[#949BA8]">Next due</h2>
            <span className="text-[11px] text-[#68707E]">Distance and date</span>
          </div>
          <div className="mt-4 divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {sortedStatuses.slice(0, 4).map((status) => (
              <div key={status.rule.type} className="py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-[12.5px] text-porcelain">{status.rule.short}</p>
                  <span className={`shrink-0 text-[11px] ${toneText[status.state]}`}>
                    {labelFor[status.state]}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="text-[11.5px] text-[#68707E]">{dueLabel(status)}</p>
                  <div className="w-24">
                    <Progress value={status.health} tone={status.state === 'overdue' ? 'crimson' : status.state === 'due-soon' ? 'amber' : 'emerald'} />
                  </div>
                </div>
              </div>
            ))}
            {!sortedStatuses.length ? (
              <p className="py-6 text-[12px] text-[#68707E]">No intervals to show yet.</p>
            ) : null}
          </div>
        </section>

        <section className="lg:border-l lg:border-white/[0.06] lg:pl-10">
          <h2 className="text-[12px] text-[#949BA8]">Alerts</h2>
          <div className="mt-4 flex items-start gap-3 border-t border-white/[0.06] pt-5">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#68707E]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[12.5px] text-porcelain">Push alerts</p>
                  <p className="mt-1 text-[11.5px] text-[#68707E]">
                    {pushEnabled ? 'Device registered' : 'Opt in to background reminders'}
                  </p>
                </div>
                <Switch
                  checked={pushEnabled}
                  onCheckedChange={() => (pushEnabled ? setPushEnabled(false) : void enablePush())}
                  label="Push alerts"
                />
              </div>
              {!pushEnabled ? (
                <button
                  type="button"
                  onClick={enablePush}
                  disabled={pushPending}
                  className="mt-3 text-[11.5px] text-[#949BA8] underline-offset-4 hover:underline disabled:opacity-50"
                >
                  {pushPending ? 'Enabling...' : 'Enable device alerts'}
                </button>
              ) : null}
              <p className="mt-5 text-[11.5px] leading-[1.65] text-[#68707E]">
                Alerts fire when a service is within {DUE_SOON_KM.toLocaleString('en-GB')} km or{' '}
                {DUE_SOON_DAYS} days. Each logged service recalculates the next target from the
                odometer and the calendar.
              </p>
            </div>
          </div>
        </section>
      </div>

      <section>
        <h2 className="text-[12px] text-[#949BA8]">Every interval</h2>
        <div className="mt-2 divide-y divide-white/[0.06] border-t border-white/[0.06]">
          {statuses.map((status, index) => (
            <motion.div
              key={status.rule.type}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04, duration: 0.4 }}
              className="py-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-medium text-porcelain">
                      {serviceLabel(status.rule.type)}
                    </p>
                    <span className={`text-[11px] ${toneText[status.state]}`}>{labelFor[status.state]}</span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-[1.6] text-[#68707E]">
                    {status.rule.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-[#949BA8]">
                    <span>
                      Last:{' '}
                      {status.lastLog ? (
                        <span className="font-num">
                          {formatDate(status.lastLog.date)} · {formatKm(status.lastLog.mileage_at_service)}
                        </span>
                      ) : (
                        'No history'
                      )}
                    </span>
                    <span>
                      Due:{' '}
                      <span className="font-num">
                        {formatKm(status.dueMileage)} · {formatDate(status.dueDate)}
                      </span>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 sm:w-52">
                  <div className="flex-1">
                    <Progress
                      value={status.health}
                      tone={status.state === 'overdue' ? 'crimson' : status.state === 'due-soon' ? 'amber' : 'emerald'}
                      label={`${serviceLabel(status.rule.type)} health`}
                    />
                    <p className="mt-2 text-[11px] text-[#68707E]">{dueLabel(status)}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onLogService(status.rule.type)}
                    className="shrink-0"
                  >
                    Log
                  </Button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4 md:px-6">
          <div>
            <h2 className="text-[12px] text-[#949BA8]">Service history</h2>
            <p className="mt-1 text-[11.5px] text-[#68707E]">{logs.length} recorded entries</p>
          </div>
          <CalendarClock className="h-4 w-4 text-[#68707E]" />
        </div>
        {sortedHistory.length ? (
          <div className="divide-y divide-white/[0.05]">
            {sortedHistory.map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-4 md:px-6">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#68707E]" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <p className="text-[12.5px] font-medium text-porcelain">{log.service_type}</p>
                    <span className="font-num text-[12px] text-[#949BA8]">{formatEuro(log.cost)}</span>
                  </div>
                  <p className="font-num text-[11.5px] text-[#68707E]">
                    {formatDate(log.date)} · {formatKm(log.mileage_at_service)}
                  </p>
                  {log.notes ? (
                    <p className="mt-1.5 text-[12px] leading-[1.6] text-[#949BA8]">{log.notes}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-8 text-center">
            <p className="text-[12px] text-[#68707E]">
              No service history yet. Log the first entry to start the predictive interval model.
            </p>
          </div>
        )}
      </section>

      <p className="px-1 text-[11.5px] leading-[1.65] text-[#68707E]">
        Intervals: oil 15,000 km / 12 months · filters 30,000 km / 24 months · brakes 40,000 km / 24
        months · timing 120,000 km / 60 months · periodic inspection per local regulation.
      </p>
    </div>
  );
}
