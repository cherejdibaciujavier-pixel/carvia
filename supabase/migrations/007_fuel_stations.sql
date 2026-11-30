-- ---------------------------------------------------------------------------
-- 7. Fuel stations: shared prices and richer fuel logs
-- ---------------------------------------------------------------------------

-- Latest price each station has been seen selling, per fuel grade. Drivers
-- report the pump price when they refuel, so the next nearby lookup starts from
-- a real figure instead of an average. Rows are shared read; writing requires a
-- signed-in user who records themselves as the reporter.
create table if not exists public.fuel_station_prices (
  id uuid primary key default gen_random_uuid(),
  station_key text not null,
  name text not null default '',
  brand text not null default '',
  fuel_type text not null
    check (fuel_type in ('diesel', 'petrol95', 'petrol98', 'lpg')),
  price_per_liter numeric(6, 3) not null check (price_per_liter > 0),
  lat double precision,
  lng double precision,
  reported_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fuel_station_prices_station_fuel_key unique (station_key, fuel_type)
);

create index if not exists fuel_station_prices_lookup_idx
  on public.fuel_station_prices (fuel_type, lat, lng);

alter table public.fuel_station_prices enable row level security;

drop policy if exists "fuel_prices_select_all" on public.fuel_station_prices;
create policy "fuel_prices_select_all" on public.fuel_station_prices
  for select using (true);

drop policy if exists "fuel_prices_insert_own" on public.fuel_station_prices;
create policy "fuel_prices_insert_own" on public.fuel_station_prices
  for insert to authenticated
  with check (auth.uid() = reported_by);

drop policy if exists "fuel_prices_update_signed_in" on public.fuel_station_prices;
create policy "fuel_prices_update_signed_in" on public.fuel_station_prices
  for update to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() = reported_by);

grant select on public.fuel_station_prices to anon, authenticated;
grant insert, update on public.fuel_station_prices to authenticated;

comment on table public.fuel_station_prices is
  'Latest per-station fuel price reported by drivers. Shared read, signed-in write.';

-- Fuel logs gain the station identity, the fuel grade, the exact save time and
-- an `odometer` alias for the mileage column the client has always written.
alter table public.fuel_logs
  add column if not exists station_key text,
  add column if not exists fuel_type text,
  add column if not exists logged_at timestamptz not null default now(),
  add column if not exists odometer integer generated always as (mileage) stored;

create index if not exists fuel_logs_logged_at_idx
  on public.fuel_logs (vehicle_id, logged_at desc);

comment on column public.fuel_logs.odometer is
  'Generated mirror of mileage, for consumers that read the odometer directly.';
comment on column public.fuel_logs.logged_at is
  'Exact save time. date remains the calendar day chosen by the driver.';
