import type { FuelLog, MaintenanceLog, Vehicle } from './types';
import { slugify } from './utils';

const HEADER = [
  'record',
  'date',
  'odometer_km',
  'service_type',
  'liters',
  'price_per_liter',
  'fuel_total_eur',
  'service_cost_eur',
  'station',
  'notes',
] as const;

/**
 * Formula injection guard: a cell beginning with =, +, -, @, tab or carriage
 * return is treated as text by prefixing an apostrophe, so a note such as
 * `=HYPERLINK("http://example.test")` can never execute in a spreadsheet.
 */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function cell(value: string | number | null | undefined) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * One flat UTF-8 sheet: fuel rows first, maintenance rows after, sorted by date.
 * The BOM keeps Excel from mangling accented notes and station names.
 */
export function buildVehicleHistoryCsv(
  vehicle: Vehicle,
  fuel: FuelLog[],
  maintenance: MaintenanceLog[],
) {
  const fuelRows = [...fuel]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((log) => [
      'fuel',
      log.date,
      log.mileage,
      '',
      log.liters.toFixed(2),
      log.price_per_liter.toFixed(3),
      log.total_cost.toFixed(2),
      '',
      log.station_name,
      '',
    ]);

  const serviceRows = [...maintenance]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((log) => [
      'maintenance',
      log.date,
      log.mileage_at_service,
      log.service_type,
      '',
      '',
      '',
      log.cost.toFixed(2),
      '',
      log.notes,
    ]);

  return `\ufeff${[HEADER, ...fuelRows, ...serviceRows]
    .map((row) => row.map(cell).join(','))
    .join('\r\n')}\r\n`;
}

export function downloadVehicleHistoryCsv(
  vehicle: Vehicle,
  fuel: FuelLog[],
  maintenance: MaintenanceLog[],
) {
  const csv = buildVehicleHistoryCsv(vehicle, fuel, maintenance);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const name = slugify(`${vehicle.make}-${vehicle.model}`) || 'carvia-vehicle';
  anchor.href = url;
  anchor.download = `${name}-history.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `${name}-history.csv`;
}
