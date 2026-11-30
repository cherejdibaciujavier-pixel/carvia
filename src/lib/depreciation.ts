import type { Vehicle } from './types';

const VALUE_FLOOR_RATIO = 0.08;

/**
 * A vehicle without a purchase price has no modelled value yet. Callers must
 * render an em dash instead of a number in that case.
 */
export function hasPurchasePrice(vehicle: Vehicle) {
  return Number.isFinite(vehicle.purchase_price) && vehicle.purchase_price > 0;
}

/**
 * Where the owned-distance clock starts. A vehicle added without a purchase
 * mileage starts at its current odometer, so it has driven 0 km so far.
 */
export function purchaseBaselineMileage(vehicle: Vehicle) {
  const stored = Number(vehicle.purchase_mileage);
  return Number.isFinite(stored) && stored > 0 ? stored : vehicle.current_mileage;
}

/**
 * Older cars carry a slightly higher per-kilometre depreciation multiplier.
 * ageFactor = 1 + 4% for every full year beyond the first.
 */
export function ageFactor(year: number, now = new Date()) {
  const age = Math.max(0, now.getFullYear() - year);
  return 1 + Math.max(0, age - 1) * 0.04;
}

export function drivenKm(vehicle: Vehicle, mileage = vehicle.current_mileage) {
  return Math.max(0, mileage - purchaseBaselineMileage(vehicle));
}

/**
 * current_estimated_value =
 *   purchase_price - (driven_km × depreciation_rate_per_km × age_factor)
 * floored at 8% of the purchase price so a vehicle never reaches zero.
 * With 0 km driven the value is exactly the purchase price.
 */
export function estimateValue(vehicle: Vehicle, mileage = vehicle.current_mileage) {
  if (!hasPurchasePrice(vehicle)) return 0;
  const raw =
    vehicle.purchase_price -
    drivenKm(vehicle, mileage) * vehicle.depreciation_rate_per_km * ageFactor(vehicle.year);
  return Math.round(
    Math.max(vehicle.purchase_price * VALUE_FLOOR_RATIO, Math.min(vehicle.purchase_price, raw)),
  );
}

export function depreciatedAmount(vehicle: Vehicle) {
  if (!hasPurchasePrice(vehicle)) return 0;
  return Math.max(0, vehicle.purchase_price - estimateValue(vehicle));
}

export function valueRetention(vehicle: Vehicle) {
  if (!hasPurchasePrice(vehicle)) return 0;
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
 * Empty when there is no purchase price to model from.
 */
export function depreciationSeries(vehicle: Vehicle, kmPerMonth = 1200): ValuePoint[] {
  if (!hasPurchasePrice(vehicle)) return [];
  const points: ValuePoint[] = [];
  const now = new Date();
  const startMileage = Math.max(
    purchaseBaselineMileage(vehicle),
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
  if (!hasPurchasePrice(vehicle)) return 0;
  return estimateValue(vehicle, vehicle.current_mileage + kmPerMonth * 12);
}

export function monthlyCostOfOwnership(vehicle: Vehicle) {
  if (!hasPurchasePrice(vehicle)) return 0;
  const annualKm = 14_400;
  return Math.round(
    annualKm * vehicle.depreciation_rate_per_km * ageFactor(vehicle.year) / 12,
  );
}
