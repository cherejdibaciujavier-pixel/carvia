import type { Vehicle } from './types';

const VALUE_FLOOR_RATIO = 0.08;

/**
 * Older cars carry a slightly higher per-kilometre depreciation multiplier.
 * ageFactor = 1 + 4% for every full year beyond the first.
 */
export function ageFactor(year: number, now = new Date()) {
  const age = Math.max(0, now.getFullYear() - year);
  return 1 + Math.max(0, age - 1) * 0.04;
}

export function drivenKm(vehicle: Vehicle, mileage = vehicle.current_mileage) {
  return Math.max(0, mileage - (vehicle.purchase_mileage ?? 0));
}

/**
 * current_estimated_value =
 *   purchase_price - (driven_km × depreciation_rate_per_km × age_factor)
 * floored at 8% of the purchase price so a vehicle never reaches zero.
 */
export function estimateValue(vehicle: Vehicle, mileage = vehicle.current_mileage) {
  const raw =
    vehicle.purchase_price -
    drivenKm(vehicle, mileage) * vehicle.depreciation_rate_per_km * ageFactor(vehicle.year);
  return Math.round(
    Math.max(vehicle.purchase_price * VALUE_FLOOR_RATIO, Math.min(vehicle.purchase_price, raw)),
  );
}

export function depreciatedAmount(vehicle: Vehicle) {
  return Math.max(0, vehicle.purchase_price - estimateValue(vehicle));
}

export function valueRetention(vehicle: Vehicle) {
  if (!vehicle.purchase_price) return 100;
  return Math.round((estimateValue(vehicle) / vehicle.purchase_price) * 100);
}

export interface ValuePoint {
  label: string;
  value: number;
  projected: boolean;
}

/**
 * 12 months of modelled history plus 12 months of projection.
 * History walks mileage backwards; projection walks it forward.
 */
export function depreciationSeries(vehicle: Vehicle, kmPerMonth = 1200): ValuePoint[] {
  const points: ValuePoint[] = [];
  const now = new Date();
  const startMileage = Math.max(
    vehicle.purchase_mileage ?? 0,
    vehicle.current_mileage - kmPerMonth * 11,
  );

  for (let i = 0; i < 12; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
    points.push({
      label: date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
      value: estimateValue(vehicle, startMileage + kmPerMonth * i),
      projected: false,
    });
  }

  for (let i = 1; i <= 12; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
    points.push({
      label: date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
      value: estimateValue(vehicle, vehicle.current_mileage + kmPerMonth * i),
      projected: true,
    });
  }

  return points;
}

export function projectedValueIn12Months(vehicle: Vehicle, kmPerMonth = 1200) {
  return estimateValue(vehicle, vehicle.current_mileage + kmPerMonth * 12);
}

export function monthlyCostOfOwnership(vehicle: Vehicle) {
  const annualKm = 14_400;
  return Math.round(
    annualKm * vehicle.depreciation_rate_per_km * ageFactor(vehicle.year) / 12,
  );
}
