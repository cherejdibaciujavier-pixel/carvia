import type { FuelLog, GarageState, MaintenanceLog, TripLog, Vehicle } from './types';
import { TUNING_PARTS } from './catalog';
import { estimateValue } from './depreciation';
import { isoDate } from './utils';

const DAY = 86_400_000;
const now = () => new Date();
const daysAgo = (days: number) => new Date(now().getTime() - days * DAY);
const monthsAgo = (months: number) => {
  const date = now();
  date.setMonth(date.getMonth() - months);
  return date;
};
const dateOnly = (date: Date) => isoDate(date);

const partById = (id: string) => {
  const found = TUNING_PARTS.find((part) => part.id === id);
  if (!found) throw new Error(`Unknown demo part ${id}`);
  return {
    part_id: found.id,
    category: found.category,
    name: found.name,
    price: found.price,
    mesh_3d_identifier: found.mesh_3d_identifier,
    installed_at: dateOnly(monthsAgo(3)),
  };
};

const audiBase: Vehicle = {
  id: 'veh-demo-audi-a3',
  user_id: 'demo-user',
  make: 'Audi',
  model: 'A3 Sedan',
  year: 2021,
  generation: '8Y (2021-2026)',
  engine: '40 TDI 2.0 quattro',
  body_style: 'sedan',
  current_mileage: 114_380,
  purchase_price: 28_596,
  purchase_mileage: 30_000,
  current_estimated_value: 0,
  depreciation_rate_per_km: 0.12,
  paint_color: '#0C0D10',
  paint_finish: 'Gloss Metallic',
  photo_url: '/media/demo/audi-a3-sedan.jpg',
  applied_parts: [
    partById('part-oz-ultraleggera-a3'),
    partById('part-duckspoiler-a3'),
    partById('part-kw-v3-a3'),
  ],
  created_at: dateOnly(monthsAgo(48)),
  catalog_id: 'cat-a3-8y-20tdi',
};

const leonBase: Vehicle = {
  id: 'veh-demo-seat-leon',
  user_id: 'demo-user',
  make: 'SEAT',
  model: 'Leon',
  year: 2022,
  generation: 'KL (2020-2026)',
  engine: '1.5 TSI 130',
  body_style: 'hatchback',
  current_mileage: 41_860,
  purchase_price: 26_400,
  purchase_mileage: 9_600,
  current_estimated_value: 0,
  depreciation_rate_per_km: 0.2,
  paint_color: '#8E1722',
  paint_finish: 'Deep Pearl',
  photo_url: '/media/demo/seat-leon.jpg',
  applied_parts: [partById('part-seat-fr-leon'), partById('part-leon-cupra-exhaust')],
  created_at: dateOnly(monthsAgo(20)),
  catalog_id: 'cat-leon-kl-15tsi',
};

const vehicles: Vehicle[] = [audiBase, leonBase].map((vehicle) => ({
  ...vehicle,
  current_estimated_value: estimateValue(vehicle),
}));

const maintenanceLog = (
  id: string,
  vehicleId: string,
  serviceType: string,
  cost: number,
  mileage: number,
  date: Date,
  nextMileage: number,
  nextDate: Date,
  notes: string,
): MaintenanceLog => ({
  id,
  vehicle_id: vehicleId,
  service_type: serviceType,
  cost,
  mileage_at_service: mileage,
  date: dateOnly(date),
  next_due_mileage: nextMileage,
  next_due_date: dateOnly(nextDate),
  notes,
});

const maintenance: MaintenanceLog[] = [
  maintenanceLog('ml-audi-oil', 'veh-demo-audi-a3', 'Engine Oil & Filter', 189, 108_000, monthsAgo(5), 123_000, monthsAgo(-7), 'Castrol Edge 5W-30 LL · Audi Madrid Norte'),
  maintenanceLog('ml-audi-filters', 'veh-demo-audi-a3', 'Air & Cabin Filters', 96, 99_000, monthsAgo(12), 129_000, monthsAgo(-12), 'MANN filter set, cabin carbon activated'),
  maintenanceLog('ml-audi-brakes', 'veh-demo-audi-a3', 'Brake Pads & Fluid', 420, 84_000, monthsAgo(24), 124_000, monthsAgo(-12), 'Front pads + DOT 4 flush · ATE'),
  maintenanceLog('ml-audi-itp', 'veh-demo-audi-a3', 'Periodic Technical Inspection (ITP/ITV)', 72, 99_500, monthsAgo(12), 129_500, monthsAgo(-12), 'Passed with no advisories'),
  maintenanceLog('ml-leon-oil', 'veh-demo-seat-leon', 'Engine Oil & Filter', 165, 32_400, monthsAgo(8), 47_400, monthsAgo(-4), 'SEAT official service · 5W-30'),
  maintenanceLog('ml-leon-brakes', 'veh-demo-seat-leon', 'Brake Pads & Fluid', 390, 30_000, monthsAgo(20), 70_000, monthsAgo(-4), 'Rear discs resurfaced'),
  maintenanceLog('ml-leon-itp', 'veh-demo-seat-leon', 'Periodic Technical Inspection (ITP/ITV)', 68, 28_900, monthsAgo(18), 58_900, monthsAgo(-6), 'ITV station Alcorcón'),
];

const fuelLog = (
  id: string,
  vehicleId: string,
  mileage: number,
  liters: number,
  price: number,
  days: number,
  station: string,
  full = true,
  coords: { lat: number; lng: number } | null = null,
): FuelLog => ({
  id,
  vehicle_id: vehicleId,
  mileage,
  liters,
  price_per_liter: price,
  total_cost: Math.round(liters * price * 100) / 100,
  station_name: station,
  location_coords: coords,
  is_full_tank: full,
  date: dateOnly(daysAgo(days)),
});

const fuel: FuelLog[] = [
  fuelLog('fl-audi-1', 'veh-demo-audi-a3', 107_940, 48.2, 1.789, 146, 'Shell A-2 km 24', true, { lat: 40.4168, lng: -3.7038 }),
  fuelLog('fl-audi-2', 'veh-demo-audi-a3', 108_820, 51.4, 1.799, 132, 'Repsol Estación Norte', true, { lat: 40.4521, lng: -3.688 }),
  fuelLog('fl-audi-3', 'veh-demo-audi-a3', 109_650, 48.2, 1.819, 117, 'Cepsa Rivas Futura', true, { lat: 40.3421, lng: -3.516 }),
  fuelLog('fl-audi-4', 'veh-demo-audi-a3', 110_500, 49.3, 1.849, 98, 'BP Oeste Plaza', true, { lat: 40.4021, lng: -3.782 }),
  fuelLog('fl-audi-5', 'veh-demo-audi-a3', 111_380, 51.0, 1.829, 79, 'Galp A-6 km 12', true, { lat: 40.4832, lng: -3.812 }),
  fuelLog('fl-audi-6', 'veh-demo-audi-a3', 112_270, 51.6, 1.809, 31, 'Shell A-2 km 24', true, { lat: 40.4168, lng: -3.7038 }),
  fuelLog('fl-audi-7', 'veh-demo-audi-a3', 112_698, 24.9, 1.789, 20, 'Repsol Estación Norte', true, { lat: 40.4521, lng: -3.688 }),
  fuelLog('fl-audi-8', 'veh-demo-audi-a3', 113_638, 54.5, 1.799, 6, 'Cepsa Rivas Futura', true, { lat: 40.3421, lng: -3.516 }),
  fuelLog('fl-leon-1', 'veh-demo-seat-leon', 38_240, 42.6, 1.769, 64, 'Ballenoil Alcorcón', true),
  fuelLog('fl-leon-2', 'veh-demo-seat-leon', 39_980, 39.8, 1.779, 33, 'Plenoil Getafe', true),
  fuelLog('fl-leon-3', 'veh-demo-seat-leon', 41_320, 40.4, 1.759, 8, 'Repsol Leganés', true),
];

const trips: TripLog[] = [
  {
    id: 'trip-demo-audi-pending',
    vehicle_id: 'veh-demo-audi-a3',
    start_time: new Date(now().getTime() - 52 * 60_000).toISOString(),
    end_time: new Date(now().getTime() - 18 * 60_000).toISOString(),
    detected_distance_km: 18.4,
    status: 'pending_confirmation',
  },
  {
    id: 'trip-demo-audi-2',
    vehicle_id: 'veh-demo-audi-a3',
    start_time: dateOnly(daysAgo(3)) + 'T08:12:00.000Z',
    end_time: dateOnly(daysAgo(3)) + 'T09:02:00.000Z',
    detected_distance_km: 42.6,
    status: 'confirmed',
  },
  {
    id: 'trip-demo-audi-3',
    vehicle_id: 'veh-demo-audi-a3',
    start_time: dateOnly(daysAgo(6)) + 'T18:30:00.000Z',
    end_time: dateOnly(daysAgo(6)) + 'T18:51:00.000Z',
    detected_distance_km: 12.1,
    status: 'confirmed',
  },
  {
    id: 'trip-demo-leon-1',
    vehicle_id: 'veh-demo-seat-leon',
    start_time: dateOnly(daysAgo(2)) + 'T07:45:00.000Z',
    end_time: dateOnly(daysAgo(2)) + 'T08:24:00.000Z',
    detected_distance_km: 27.8,
    status: 'confirmed',
  },
];

export function demoGarage(): GarageState {
  return {
    vehicles: vehicles.map((vehicle) => ({ ...vehicle, applied_parts: [...vehicle.applied_parts] })),
    maintenance: maintenance.map((log) => ({ ...log })),
    fuel: fuel.map((log) => ({ ...log })),
    trips: trips.map((trip) => ({ ...trip })),
  };
}

export function emptyGarage(): GarageState {
  return { vehicles: [], maintenance: [], fuel: [], trips: [] };
}
