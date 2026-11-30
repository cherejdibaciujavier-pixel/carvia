-- ===========================================================================
-- Infricar · 001_initial_autolog.sql
-- Idempotent schema, reference seed data and Row Level Security.
-- Run with: supabase db push   (or paste into the SQL editor)
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  subscription_tier text not null default 'free'
    check (subscription_tier in ('free', 'premium')),
  accepted_terms_at timestamptz,
  cookie_preferences jsonb not null default '{}'::jsonb,
  fcm_token text,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists accepted_terms_at timestamptz,
  add column if not exists cookie_preferences jsonb not null default '{}'::jsonb,
  add column if not exists fcm_token text,
  add column if not exists subscription_tier text not null default 'free';

-- ---------------------------------------------------------------------------
-- 2. Reference catalog (read-only for everyone)
-- ---------------------------------------------------------------------------
create table if not exists public.vehicle_catalog (
  id uuid primary key default gen_random_uuid(),
  make text not null,
  model text not null,
  year_start integer not null check (year_start between 1950 and 2100),
  year_end integer not null check (year_end between 1950 and 2100),
  engine text not null,
  body_style text not null
    check (body_style in ('sedan', 'hatchback', 'coupe', 'suv', 'wagon')),
  base_depreciation_rate_per_km numeric(8, 4) not null default 0.30,
  default_model_3d_url text,
  created_at timestamptz not null default now(),
  constraint vehicle_catalog_years_valid check (year_end >= year_start),
  constraint vehicle_catalog_unique unique (make, model, year_start, year_end, engine)
);

-- ---------------------------------------------------------------------------
-- 3. Vehicles
-- ---------------------------------------------------------------------------
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  make text not null,
  model text not null,
  year integer not null check (year between 1950 and 2100),
  engine text not null,
  body_style text not null
    check (body_style in ('sedan', 'hatchback', 'coupe', 'suv', 'wagon')),
  current_mileage integer not null default 0 check (current_mileage >= 0),
  purchase_price numeric(12, 2) not null default 0 check (purchase_price >= 0),
  -- Mileage at acquisition: needed for the driven-km depreciation formula.
  purchase_mileage integer not null default 0 check (purchase_mileage >= 0),
  current_estimated_value numeric(12, 2) not null default 0,
  depreciation_rate_per_km numeric(8, 4) not null default 0.30,
  paint_color text not null default '#0C0D10',
  paint_finish text not null default 'Gloss Metallic'
    check (paint_finish in ('Gloss Metallic', 'Satin Matte', 'Deep Pearl')),
  model_3d_url text,
  applied_parts jsonb not null default '[]'::jsonb,
  catalog_id uuid references public.vehicle_catalog (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists vehicles_user_id_idx on public.vehicles (user_id);

-- ---------------------------------------------------------------------------
-- 4. Maintenance logs
-- ---------------------------------------------------------------------------
create table if not exists public.maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  service_type text not null,
  cost numeric(10, 2) not null default 0 check (cost >= 0),
  mileage_at_service integer not null check (mileage_at_service >= 0),
  date date not null default current_date,
  next_due_mileage integer,
  next_due_date date,
  notes text default '',
  created_at timestamptz not null default now()
);

create index if not exists maintenance_logs_vehicle_idx
  on public.maintenance_logs (vehicle_id, date desc);

-- ---------------------------------------------------------------------------
-- 5. Fuel logs
-- ---------------------------------------------------------------------------
create table if not exists public.fuel_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  liters numeric(8, 2) not null check (liters > 0),
  price_per_liter numeric(6, 3) not null check (price_per_liter > 0),
  total_cost numeric(10, 2) not null default 0 check (total_cost >= 0),
  mileage integer not null check (mileage >= 0),
  station_name text default '',
  location_coords jsonb,
  is_full_tank boolean not null default true,
  date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists fuel_logs_vehicle_idx
  on public.fuel_logs (vehicle_id, date desc);

-- ---------------------------------------------------------------------------
-- 6. Trip logs
-- ---------------------------------------------------------------------------
create table if not exists public.trip_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  detected_distance_km numeric(8, 1) not null check (detected_distance_km >= 0),
  status text not null default 'pending_confirmation'
    check (status in ('pending_confirmation', 'confirmed', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists trip_logs_vehicle_idx
  on public.trip_logs (vehicle_id, start_time desc);

-- ---------------------------------------------------------------------------
-- 7. Tuning parts
-- ---------------------------------------------------------------------------
create table if not exists public.tuning_parts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null
    check (category in ('wheels', 'spoiler', 'exhaust', 'suspension', 'bodykit')),
  compatible_make text not null,
  -- 'All' means every model of compatible_make.
  compatible_model text not null,
  compatible_year_start integer not null,
  compatible_year_end integer not null,
  price numeric(10, 2) not null check (price >= 0),
  supplier_name text not null,
  affiliate_url text not null,
  mesh_3d_identifier text not null,
  created_at timestamptz not null default now(),
  constraint tuning_parts_years_valid check (compatible_year_end >= compatible_year_start),
  constraint tuning_parts_unique unique (
    name, compatible_make, compatible_model, compatible_year_start
  )
);

create index if not exists tuning_parts_compat_idx
  on public.tuning_parts (compatible_make, compatible_model, category);

-- ---------------------------------------------------------------------------
-- 8. New-user bootstrap
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, accepted_terms_at)
  values (
    new.id,
    coalesce(new.email, ''),
    case
      when new.raw_user_meta_data ? 'accepted_terms_at'
        then nullif(new.raw_user_meta_data ->> 'accepted_terms_at', '')::timestamptz
      else null
    end
  )
  on conflict (id) do update
    set email = excluded.email,
        accepted_terms_at = coalesce(public.profiles.accepted_terms_at, excluded.accepted_terms_at);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 9. Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.fuel_logs enable row level security;
alter table public.trip_logs enable row level security;
alter table public.vehicle_catalog enable row level security;
alter table public.tuning_parts enable row level security;

-- Profiles: owner only.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Reference catalogs: public read-only.
drop policy if exists "catalog_read_all" on public.vehicle_catalog;
create policy "catalog_read_all" on public.vehicle_catalog
  for select to anon, authenticated using (true);

drop policy if exists "tuning_parts_read_all" on public.tuning_parts;
create policy "tuning_parts_read_all" on public.tuning_parts
  for select to anon, authenticated using (true);

-- Vehicles: strictly the owner.
drop policy if exists "vehicles_select_own" on public.vehicles;
create policy "vehicles_select_own" on public.vehicles
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "vehicles_insert_own" on public.vehicles;
create policy "vehicles_insert_own" on public.vehicles
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "vehicles_update_own" on public.vehicles;
create policy "vehicles_update_own" on public.vehicles
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "vehicles_delete_own" on public.vehicles;
create policy "vehicles_delete_own" on public.vehicles
  for delete to authenticated using (auth.uid() = user_id);

-- Child logs: reachable only through an owned vehicle.
drop policy if exists "maintenance_select_own" on public.maintenance_logs;
create policy "maintenance_select_own" on public.maintenance_logs
  for select to authenticated using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "maintenance_insert_own" on public.maintenance_logs;
create policy "maintenance_insert_own" on public.maintenance_logs
  for insert to authenticated with check (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "maintenance_update_own" on public.maintenance_logs;
create policy "maintenance_update_own" on public.maintenance_logs
  for update to authenticated
  using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "maintenance_delete_own" on public.maintenance_logs;
create policy "maintenance_delete_own" on public.maintenance_logs
  for delete to authenticated using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "fuel_select_own" on public.fuel_logs;
create policy "fuel_select_own" on public.fuel_logs
  for select to authenticated using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "fuel_insert_own" on public.fuel_logs;
create policy "fuel_insert_own" on public.fuel_logs
  for insert to authenticated with check (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "fuel_update_own" on public.fuel_logs;
create policy "fuel_update_own" on public.fuel_logs
  for update to authenticated
  using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "fuel_delete_own" on public.fuel_logs;
create policy "fuel_delete_own" on public.fuel_logs
  for delete to authenticated using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "trips_select_own" on public.trip_logs;
create policy "trips_select_own" on public.trip_logs
  for select to authenticated using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "trips_insert_own" on public.trip_logs;
create policy "trips_insert_own" on public.trip_logs
  for insert to authenticated with check (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "trips_update_own" on public.trip_logs;
create policy "trips_update_own" on public.trip_logs
  for update to authenticated
  using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "trips_delete_own" on public.trip_logs;
create policy "trips_delete_own" on public.trip_logs
  for delete to authenticated using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- 10. Storage buckets (vehicle photos private, shared 3D models public)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('vehicle-media', 'vehicle-media', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('vehicle-models', 'vehicle-models', true)
on conflict (id) do nothing;

drop policy if exists "vehicle_media_read_own" on storage.objects;
create policy "vehicle_media_read_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'vehicle-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_media_write_own" on storage.objects;
create policy "vehicle_media_write_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'vehicle-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_media_delete_own" on storage.objects;
create policy "vehicle_media_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'vehicle-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_models_read_all" on storage.objects;
create policy "vehicle_models_read_all" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'vehicle-models');

-- ---------------------------------------------------------------------------
-- 11. Seed: vehicle catalog
-- ---------------------------------------------------------------------------
insert into public.vehicle_catalog
  (make, model, year_start, year_end, engine, body_style,
   base_depreciation_rate_per_km, default_model_3d_url)
values
  ('Audi', 'A3 Sedan', 2013, 2020, '1.6 TDI 110', 'sedan', 0.3000, 'procedural://audi/sedan'),
  ('Audi', 'A3 Sedan', 2013, 2020, '2.0 TDI 150', 'sedan', 0.3000, 'procedural://audi/sedan'),
  ('Audi', 'A3 Sedan', 2021, 2026, '35 TFSI 1.5 MHEV', 'sedan', 0.3000, 'procedural://audi/sedan'),
  ('Audi', 'A3 Sedan', 2021, 2026, '40 TDI 2.0 quattro', 'sedan', 0.3200, 'procedural://audi/sedan'),
  ('Audi', 'A4 Avant', 2020, 2026, '40 TDI 2.0', 'wagon', 0.2800, 'procedural://audi/wagon'),
  ('Audi', 'A5 Coupé', 2021, 2026, '40 TFSI 2.0', 'coupe', 0.3600, 'procedural://audi/coupe'),
  ('Audi', 'Q3', 2019, 2026, '35 TFSI 1.5', 'suv', 0.3800, 'procedural://audi/suv'),
  ('BMW', '320d', 2019, 2026, '2.0 TwinPower Turbo', 'sedan', 0.3200, 'procedural://bmw/sedan'),
  ('BMW', '118i', 2020, 2026, '1.5 TwinPower Turbo', 'hatchback', 0.2600, 'procedural://bmw/hatchback'),
  ('BMW', '420i Coupé', 2021, 2026, '2.0 TwinPower Turbo', 'coupe', 0.3800, 'procedural://bmw/coupe'),
  ('BMW', 'X3', 2018, 2026, 'xDrive20d 2.0', 'suv', 0.4000, 'procedural://bmw/suv'),
  ('Volkswagen', 'Golf', 2020, 2026, '1.5 eTSI 150', 'hatchback', 0.2400, 'procedural://volkswagen/hatchback'),
  ('Volkswagen', 'Golf', 2020, 2026, '2.0 TDI 150', 'hatchback', 0.2500, 'procedural://volkswagen/hatchback'),
  ('Volkswagen', 'Golf Variant', 2021, 2026, '2.0 TDI 150', 'wagon', 0.2700, 'procedural://volkswagen/wagon'),
  ('Volkswagen', 'Passat', 2019, 2026, '2.0 TDI 150', 'sedan', 0.2900, 'procedural://volkswagen/sedan'),
  ('Volkswagen', 'T-Roc', 2021, 2026, '1.5 TSI 150', 'suv', 0.3600, 'procedural://volkswagen/suv'),
  ('SEAT', 'Leon', 2020, 2026, '1.5 TSI 130', 'hatchback', 0.2400, 'procedural://seat/hatchback'),
  ('SEAT', 'Leon', 2020, 2026, '2.0 TDI 150', 'hatchback', 0.2500, 'procedural://seat/hatchback'),
  ('SEAT', 'Ateca', 2020, 2026, '1.5 TSI 150', 'suv', 0.3500, 'procedural://seat/suv'),
  ('Mercedes-Benz', 'C-Class', 2021, 2026, 'C 220 d 2.0', 'sedan', 0.3400, 'procedural://mercedes-benz/sedan'),
  ('Mercedes-Benz', 'GLC', 2020, 2026, 'GLC 300 de PHEV', 'suv', 0.4200, 'procedural://mercedes-benz/suv'),
  ('Mercedes-Benz', 'CLA Coupé', 2019, 2026, 'CLA 200 1.3', 'coupe', 0.3500, 'procedural://mercedes-benz/coupe'),
  ('CUPRA', 'Formentor', 2021, 2026, '1.5 TSI 150', 'suv', 0.3700, 'procedural://cupra/suv'),
  ('CUPRA', 'Formentor', 2021, 2026, 'VZ 2.0 TSI 310 4Drive', 'suv', 0.4000, 'procedural://cupra/suv'),
  ('CUPRA', 'Leon', 2021, 2026, '1.5 TSI 150', 'hatchback', 0.2600, 'procedural://cupra/hatchback'),
  ('Škoda', 'Octavia Combi', 2020, 2026, '2.0 TDI 150', 'wagon', 0.2600, 'procedural://skoda/wagon'),
  ('Volvo', 'XC60', 2018, 2026, 'B4 2.0 Mild Hybrid', 'suv', 0.3900, 'procedural://volvo/suv')
on conflict (make, model, year_start, year_end, engine) do update
  set body_style = excluded.body_style,
      base_depreciation_rate_per_km = excluded.base_depreciation_rate_per_km,
      default_model_3d_url = excluded.default_model_3d_url;

-- ---------------------------------------------------------------------------
-- 12. Seed: tuning parts
-- ---------------------------------------------------------------------------
insert into public.tuning_parts
  (name, category, compatible_make, compatible_model, compatible_year_start,
   compatible_year_end, price, supplier_name, affiliate_url, mesh_3d_identifier)
values
  ('OZ Racing Ultraleggera 19"', 'wheels', 'Audi', 'A3 Sedan', 2013, 2026, 1480, 'OZ Racing', 'https://parts.infricar.app/affiliate/part-oz-ultraleggera-a3?utm_source=carvia&utm_medium=studio', 'wheel-forged-5spoke'),
  ('Audi Sport Cast 19"', 'wheels', 'Audi', 'A3 Sedan', 2021, 2026, 1150, 'Audi Genuine Accessories', 'https://parts.infricar.app/affiliate/part-audi-sport-cast-a3?utm_source=carvia&utm_medium=studio', 'wheel-mesh-titanium'),
  ('BBS CH-R 19"', 'wheels', 'Volkswagen', 'Golf', 2020, 2026, 1690, 'BBS', 'https://parts.infricar.app/affiliate/part-bbs-chr-golf?utm_source=carvia&utm_medium=studio', 'wheel-forged-5spoke'),
  ('HRE FF11 20"', 'wheels', 'BMW', '320d', 2019, 2026, 2350, 'HRE Performance Wheels', 'https://parts.infricar.app/affiliate/part-hre-ff11-bmw?utm_source=carvia&utm_medium=studio', 'wheel-mesh-titanium'),
  ('Vossen HF-5 21"', 'wheels', 'CUPRA', 'Formentor', 2021, 2026, 2790, 'Vossen Wheels', 'https://parts.infricar.app/affiliate/part-vossen-hf5-formentor?utm_source=carvia&utm_medium=studio', 'wheel-aero-disc'),
  ('SEAT FR Performance 18"', 'wheels', 'SEAT', 'Leon', 2020, 2026, 980, 'SEAT Sport', 'https://parts.infricar.app/affiliate/part-seat-fr-leon?utm_source=carvia&utm_medium=studio', 'wheel-mesh-titanium'),
  ('AMG Multi-Spoke 19"', 'wheels', 'Mercedes-Benz', 'All', 2019, 2026, 1890, 'Mercedes-AMG', 'https://parts.infricar.app/affiliate/part-amg-mercedes?utm_source=carvia&utm_medium=studio', 'wheel-forged-5spoke'),
  ('Volkswagen Estoril 19"', 'wheels', 'Volkswagen', 'All', 2019, 2026, 1320, 'Volkswagen R', 'https://parts.infricar.app/affiliate/part-vw-estoril?utm_source=carvia&utm_medium=studio', 'wheel-mesh-titanium'),
  ('Carbon Ducktail Spoiler', 'spoiler', 'Audi', 'A3 Sedan', 2021, 2026, 420, 'Maxton Design', 'https://parts.infricar.app/affiliate/part-duckspoiler-a3?utm_source=carvia&utm_medium=studio', 'spoiler-ducktail'),
  ('M Performance Rear Lip', 'spoiler', 'BMW', '320d', 2019, 2026, 560, 'BMW M Performance', 'https://parts.infricar.app/affiliate/part-mperf-bmw?utm_source=carvia&utm_medium=studio', 'spoiler-ducktail'),
  ('Swan-Neck Rear Wing', 'spoiler', 'CUPRA', 'Formentor', 2021, 2026, 890, 'Prior Design', 'https://parts.infricar.app/affiliate/part-swanneck-formentor?utm_source=carvia&utm_medium=studio', 'spoiler-swan-neck'),
  ('Clubsport Roof Spoiler', 'spoiler', 'Volkswagen', 'Golf', 2020, 2026, 390, 'Volkswagen R', 'https://parts.infricar.app/affiliate/part-golf-clubsport-spoiler?utm_source=carvia&utm_medium=studio', 'spoiler-roof'),
  ('FR Roof Spoiler Extension', 'spoiler', 'SEAT', 'Leon', 2020, 2026, 310, 'SEAT Sport', 'https://parts.infricar.app/affiliate/part-leon-roof-spoiler?utm_source=carvia&utm_medium=studio', 'spoiler-roof'),
  ('Akrapovič Evolution Line', 'exhaust', 'Audi', 'A3 Sedan', 2013, 2026, 2190, 'Akrapovič', 'https://parts.infricar.app/affiliate/part-akrapovic-a3?utm_source=carvia&utm_medium=studio', 'exhaust-quad-titanium'),
  ('Milltek Cat-Back System', 'exhaust', 'Volkswagen', 'Golf', 2020, 2026, 1290, 'Milltek Sport', 'https://parts.infricar.app/affiliate/part-milltek-golf?utm_source=carvia&utm_medium=studio', 'exhaust-dual-carbon'),
  ('Remus Quad Sport Exhaust', 'exhaust', 'BMW', '320d', 2019, 2026, 1750, 'Remus', 'https://parts.infricar.app/affiliate/part-remus-bmw?utm_source=carvia&utm_medium=studio', 'exhaust-quad-titanium'),
  ('CUPRA Quad Titanium Tips', 'exhaust', 'SEAT', 'Leon', 2020, 2026, 1090, 'CUPRA Racing', 'https://parts.infricar.app/affiliate/part-leon-cupra-exhaust?utm_source=carvia&utm_medium=studio', 'exhaust-dual-carbon'),
  ('KW Variant 3 Coilover', 'suspension', 'Audi', 'A3 Sedan', 2013, 2026, 1990, 'KW Suspensions', 'https://parts.infricar.app/affiliate/part-kw-v3-a3?utm_source=carvia&utm_medium=studio', 'suspension-coilover-street'),
  ('H&R Street Performance', 'suspension', 'SEAT', 'Leon', 2020, 2026, 1190, 'H&R Spezialfedern', 'https://parts.infricar.app/affiliate/part-hr-leon?utm_source=carvia&utm_medium=studio', 'suspension-coilover-street'),
  ('Bilstein B16 PSS10', 'suspension', 'BMW', '320d', 2019, 2026, 2190, 'Bilstein', 'https://parts.infricar.app/affiliate/part-bilstein-b16-bmw?utm_source=carvia&utm_medium=studio', 'suspension-coilover-track'),
  ('Eibach Pro-Street-S', 'suspension', 'Volkswagen', 'Golf', 2020, 2026, 1090, 'Eibach', 'https://parts.infricar.app/affiliate/part-eibach-golf?utm_source=carvia&utm_medium=studio', 'suspension-coilover-street'),
  ('Maxton Carbon Aero Kit', 'bodykit', 'Audi', 'A3 Sedan', 2021, 2026, 690, 'Maxton Design', 'https://parts.infricar.app/affiliate/part-maxton-a3-kit?utm_source=carvia&utm_medium=studio', 'bodykit-carbon-lip'),
  ('Prior Widebody Aero Kit', 'bodykit', 'BMW', '320d', 2019, 2026, 3900, 'Prior Design', 'https://parts.infricar.app/affiliate/part-prior-bmw-wide?utm_source=carvia&utm_medium=studio', 'bodykit-wide-arch'),
  ('CUPRA Aero Splitter Kit', 'bodykit', 'SEAT', 'Leon', 2020, 2026, 620, 'CUPRA Racing', 'https://parts.infricar.app/affiliate/part-leon-aero-kit?utm_source=carvia&utm_medium=studio', 'bodykit-carbon-lip'),
  ('Carbon Diffuser & Skirts', 'bodykit', 'CUPRA', 'Formentor', 2021, 2026, 1250, 'Maxton Design', 'https://parts.infricar.app/affiliate/part-formentor-diffuser?utm_source=carvia&utm_medium=studio', 'bodykit-diffuser')
on conflict (name, compatible_make, compatible_model, compatible_year_start) do update
  set category = excluded.category,
      compatible_year_end = excluded.compatible_year_end,
      price = excluded.price,
      supplier_name = excluded.supplier_name,
      affiliate_url = excluded.affiliate_url,
      mesh_3d_identifier = excluded.mesh_3d_identifier;
