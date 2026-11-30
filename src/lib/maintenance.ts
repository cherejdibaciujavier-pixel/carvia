import type { MaintenanceLog, Vehicle } from './types';
import { addMonths, clamp, daysBetween, daysUntil, formatDate, isoDate } from './utils';

export interface ServiceRule {
  type: string;
  short: string;
  intervalKm: number;
  intervalMonths: number;
  description: string;
}

export const SERVICE_INTERVALS: ServiceRule[] = [
  {
    type: 'Engine Oil & Filter',
    short: 'Oil',
    intervalKm: 15_000,
    intervalMonths: 12,
    description: 'Long-life synthetic oil and filter element',
  },
  {
    type: 'Air & Cabin Filters',
    short: 'Filters',
    intervalKm: 30_000,
    intervalMonths: 24,
    description: 'Engine intake and cabin micro-filter',
  },
  {
    type: 'Brake Pads & Fluid',
    short: 'Brakes',
    intervalKm: 40_000,
    intervalMonths: 24,
    description: 'Pads, discs inspection and DOT 4 fluid flush',
  },
  {
    type: 'Timing Belt / Chain',
    short: 'Timing',
    intervalKm: 120_000,
    intervalMonths: 60,
    description: 'Timing drive, tensioner and auxiliary belt',
  },
  {
    type: 'Periodic Technical Inspection (ITP/ITV)',
    short: 'Inspection',
    intervalKm: 30_000,
    intervalMonths: 24,
    description: 'Statutory roadworthiness inspection',
  },
];

export type ServiceState = 'healthy' | 'due-soon' | 'overdue' | 'baseline';

export interface ServiceStatus {
  rule: ServiceRule;
  lastLog: MaintenanceLog | null;
  dueMileage: number;
  dueDate: string;
  remainingKm: number;
  remainingDays: number;
  health: number;
  state: ServiceState;
}

export const DUE_SOON_KM = 1000;
export const DUE_SOON_DAYS = 14;

const roundUpTo = (value: number, step: number) => Math.ceil(value / step) * step;

export function latestLogFor(
  logs: MaintenanceLog[],
  vehicleId: string,
  serviceType: string,
): MaintenanceLog | null {
  const matching = logs
    .filter((log) => log.vehicle_id === vehicleId && log.service_type === serviceType)
    .sort((a, b) => {
      if (a.mileage_at_service !== b.mileage_at_service) {
        return b.mileage_at_service - a.mileage_at_service;
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  return matching[0] ?? null;
}

export function serviceStatuses(vehicle: Vehicle, logs: MaintenanceLog[]): ServiceStatus[] {
  return SERVICE_INTERVALS.map((rule) => {
    const lastLog = latestLogFor(logs, vehicle.id, rule.type);
    // With no history we cannot know when the car was last serviced, so the
    // schedule starts from today's odometer instead of assuming a service fell
    // exactly on an interval boundary (which made fresh cars look near-due).
    const baselineMileage = lastLog?.mileage_at_service ?? vehicle.current_mileage;

    const dueMileage =
      lastLog?.next_due_mileage && lastLog.next_due_mileage > 0
        ? lastLog.next_due_mileage
        : roundUpTo(baselineMileage + rule.intervalKm, 1000);

    const dueDate = lastLog?.next_due_date
      ? lastLog.next_due_date
      : addMonths(lastLog?.date ?? new Date(), rule.intervalMonths)
          .toISOString()
          .slice(0, 10);

    const remainingKm = Math.round(dueMileage - vehicle.current_mileage);
    const remainingDays = daysUntil(dueDate);
    const kmHealth = clamp((remainingKm / rule.intervalKm) * 100, 0, 100);
    const dayHealth = clamp((remainingDays / (rule.intervalMonths * 30)) * 100, 0, 100);
    const health = Math.round(Math.min(kmHealth, dayHealth));

    // A car with no logged history only loses health once an interval is
    // actually close (within 15% of its mileage or time window) or overdue.
    const farFromDue =
      !lastLog &&
      remainingKm > Math.round(rule.intervalKm * 0.15) &&
      remainingDays > Math.round(rule.intervalMonths * 30 * 0.15);

    let state: ServiceState = 'healthy';
    if (!lastLog) state = 'baseline';
    if (remainingKm <= 0 || remainingDays < 0) state = 'overdue';
    else if (remainingKm <= DUE_SOON_KM || remainingDays <= DUE_SOON_DAYS) state = 'due-soon';

    return {
      rule,
      lastLog,
      dueMileage,
      dueDate,
      remainingKm,
      remainingDays,
      health: state === 'overdue' ? 0 : farFromDue ? 100 : health,
      state,
    };
  });
}

export function vehicleHealthScore(vehicle: Vehicle, logs: MaintenanceLog[]) {
  const statuses = serviceStatuses(vehicle, logs);
  if (!statuses.length) return 100;
  const score =
    statuses.reduce((total, status) => {
      if (status.state === 'overdue') return total + 0;
      if (status.state === 'baseline') return total + status.health;
      if (status.state === 'due-soon') return total + Math.min(78, Math.max(55, status.health));
      return total + Math.max(85, status.health);
    }, 0) / statuses.length;
  return Math.round(clamp(score, 0, 100));
}

export function buildMaintenanceSchedule(rule: ServiceRule, inputMil: number, inputDate: string) {
  return {
    next_due_mileage: roundUpTo(inputMil + rule.intervalKm, 500),
    next_due_date: addMonths(inputDate, rule.intervalMonths).toISOString().slice(0, 10),
  };
}

export function ruleFor(serviceType: string): ServiceRule {
  return (
    SERVICE_INTERVALS.find((rule) => rule.type === serviceType) ?? {
      type: serviceType,
      short: serviceType,
      intervalKm: 15_000,
      intervalMonths: 12,
      description: 'Custom service interval',
    }
  );
}

export function pendingAlerts(vehicle: Vehicle, logs: MaintenanceLog[]) {
  return serviceStatuses(vehicle, logs).filter(
    (status) => status.state === 'due-soon' || status.state === 'overdue',
  );
}

export function dueLabel(status: ServiceStatus) {
  if (status.state === 'overdue') {
    const overdueKm = Math.abs(status.remainingKm);
    return `${overdueKm.toLocaleString('en-GB')} km overdue`;
  }
  if (status.remainingKm <= DUE_SOON_KM) {
    return `${status.remainingKm.toLocaleString('en-GB')} km remaining`;
  }
  const days = daysBetween(new Date(), status.dueDate);
  if (days <= DUE_SOON_DAYS) return `${Math.max(0, days)} days remaining`;
  return `Due ${formatDate(status.dueDate)}`;
}

export function nextServiceForecast(vehicle: Vehicle, logs: MaintenanceLog[]) {
  const statuses = serviceStatuses(vehicle, logs).sort(
    (a, b) => a.remainingKm - b.remainingKm,
  );
  return statuses[0] ?? null;
}

export const todayIso = () => isoDate();
