import type { FuelLog, MaintenanceLog } from './types';

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Exact direct spend for the current calendar month, from the user's logs.
 * Depreciation is deliberately excluded. That is the Pro true-cost layer.
 */
export function monthlyDirectSpend(
  fuel: FuelLog[],
  maintenance: MaintenanceLog[],
  now = new Date(),
) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const inMonth = (date: string) => {
    const time = new Date(date).getTime();
    return Number.isFinite(time) && time >= start && time < end;
  };

  const fuelTotal = round2(
    fuel.filter((log) => inMonth(log.date)).reduce((sum, log) => sum + log.total_cost, 0),
  );
  const serviceTotal = round2(
    maintenance.filter((log) => inMonth(log.date)).reduce((sum, log) => sum + log.cost, 0),
  );

  return {
    fuel: fuelTotal,
    service: serviceTotal,
    total: round2(fuelTotal + serviceTotal),
    fuelEntries: fuel.filter((log) => inMonth(log.date)).length,
    serviceEntries: maintenance.filter((log) => inMonth(log.date)).length,
    monthLabel: now.toLocaleDateString('en-GB', { month: 'long' }),
  };
}
