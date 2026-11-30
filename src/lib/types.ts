import type { PhotoFraming } from './photoFraming';

export type SubscriptionTier = 'free' | 'premium';

export type BodyStyle =
  | 'sedan'
  | 'hatchback'
  | 'coupe'
  | 'suv'
  | 'wagon'
  | 'convertible'
  | 'pickup';

export type PaintFinish = 'Gloss Metallic' | 'Satin Matte' | 'Deep Pearl';

export type PartCategory = 'wheels' | 'spoiler' | 'exhaust' | 'suspension' | 'bodykit';

export type TripStatus = 'pending_confirmation' | 'confirmed' | 'dismissed';

export interface CookiePreferences {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  updated_at: string;
  /** BCP-47 base tag of the cockpit language, e.g. "ro". */
  locale?: string;
}

export interface Profile {
  id: string;
  email: string;
  subscription_tier: SubscriptionTier;
  accepted_terms_at: string | null;
  cookie_preferences: CookiePreferences | null;
  fcm_token: string | null;
  created_at: string;
}

export interface VehicleCatalogEntry {
  id: string;
  make: string;
  model: string;
  generation: string;
  year_start: number;
  year_end: number;
  engine: string;
  body_style: BodyStyle;
  base_depreciation_rate_per_km: number;
}

export interface AppliedPart {
  part_id: string;
  category: PartCategory;
  name: string;
  price: number;
  mesh_3d_identifier: string;
  installed_at: string;
}

export interface Vehicle {
  id: string;
  user_id: string;
  make: string;
  model: string;
  year: number;
  generation?: string;
  engine: string;
  body_style: BodyStyle;
  current_mileage: number;
  purchase_price: number;
  purchase_mileage: number;
  current_estimated_value: number;
  depreciation_rate_per_km: number;
  paint_color: string;
  paint_finish: PaintFinish;
  /** Permanent public Storage URL resolved from photo_path for display. */
  photo_url: string;
  /** Stable Storage object path. Never a blob URL or a signed URL with a token. */
  photo_path?: string | null;
  /** Cloud framing, mirrored in memory for the reveal stage and hero. */
  photo_framing?: PhotoFraming | null;
  applied_parts: AppliedPart[];
  created_at: string;
  catalog_id?: string | null;
}

export interface MaintenanceLog {
  id: string;
  vehicle_id: string;
  service_type: string;
  cost: number;
  mileage_at_service: number;
  date: string;
  next_due_mileage: number;
  next_due_date: string;
  notes: string;
}

export type FuelType = 'diesel' | 'petrol95' | 'petrol98' | 'lpg';

export interface FuelLog {
  id: string;
  vehicle_id: string;
  liters: number;
  price_per_liter: number;
  total_cost: number;
  /** Odometer reading at the pump. Stored as `mileage`, exposed as `odometer` in Postgres. */
  mileage: number;
  station_name: string;
  /** Provider-stable station id, so prices can be shared between drivers. */
  station_key?: string | null;
  fuel_type?: FuelType | null;
  location_coords: { lat: number; lng: number } | null;
  is_full_tank: boolean;
  date: string;
  /** Exact save time; `date` stays the calendar day the driver chose. */
  logged_at?: string | null;
}

export interface TripLog {
  id: string;
  vehicle_id: string;
  start_time: string;
  end_time: string;
  detected_distance_km: number;
  status: TripStatus;
}

export interface TuningPart {
  id: string;
  name: string;
  category: PartCategory;
  compatible_make: string;
  compatible_model: string;
  compatible_year_start: number;
  compatible_year_end: number;
  price: number;
  supplier_name: string;
  affiliate_url: string;
  mesh_3d_identifier: string;
}

export interface GarageState {
  vehicles: Vehicle[];
  maintenance: MaintenanceLog[];
  fuel: FuelLog[];
  trips: TripLog[];
}

export interface NewVehicleInput {
  make: string;
  model: string;
  year: number;
  generation?: string;
  engine: string;
  body_style: BodyStyle;
  current_mileage: number;
  purchase_price: number;
  purchase_mileage: number;
  depreciation_rate_per_km: number;
  paint_color: string;
  paint_finish: PaintFinish;
  photo_url: string;
  catalog_id: string | null;
}

export interface MaintenanceInput {
  service_type: string;
  cost: number;
  mileage_at_service: number;
  date: string;
  notes: string;
}

export interface FuelInput {
  liters: number;
  price_per_liter: number;
  /** The amount actually paid, which wins over litres x price when present. */
  total_cost?: number;
  mileage: number;
  station_name: string;
  station_key?: string | null;
  fuel_type?: FuelType | null;
  location_coords: { lat: number; lng: number } | null;
  is_full_tank: boolean;
  date: string;
  logged_at?: string;
}
