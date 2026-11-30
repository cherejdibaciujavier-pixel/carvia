-- ===========================================================================
-- Infricar · complete Supabase setup
-- Paste this entire file into the Supabase SQL Editor and run it once.
-- Idempotent: safe to run again after future changes.
--
-- Covers: profiles, catalog, vehicles, logs, documents, RLS, Storage buckets,
-- Realtime cross-device sync, withdrawal_requests and account erasure.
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
  stripe_customer_id text,
  accepted_terms_at timestamptz,
  cookie_preferences jsonb not null default '{}'::jsonb,
  fcm_token text,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists email text,
  add column if not exists subscription_tier text not null default 'free',
  add column if not exists stripe_customer_id text,
  add column if not exists accepted_terms_at timestamptz,
  add column if not exists cookie_preferences jsonb not null default '{}'::jsonb,
  add column if not exists fcm_token text;

-- ---------------------------------------------------------------------------
-- 2. Reference catalog (read-only). The app also ships this data locally.
-- ---------------------------------------------------------------------------
create table if not exists public.vehicle_catalog (
  id uuid primary key default gen_random_uuid(),
  make text not null,
  model text not null,
  generation text not null default '',
  year_start integer not null check (year_start between 1950 and 2100),
  year_end integer not null check (year_end between 1950 and 2100),
  engine text not null,
  body_style text not null,
  base_depreciation_rate_per_km numeric(8, 4) not null default 0.30,
  created_at timestamptz not null default now(),
  constraint vehicle_catalog_years_valid check (year_end >= year_start),
  constraint vehicle_catalog_unique unique (make, model, year_start, year_end, engine)
);

alter table public.vehicle_catalog
  add column if not exists generation text not null default '';

alter table public.vehicle_catalog drop constraint if exists vehicle_catalog_body_style_check;
alter table public.vehicle_catalog
  add constraint vehicle_catalog_body_style_check
  check (body_style in ('sedan', 'hatchback', 'coupe', 'suv', 'wagon', 'convertible', 'pickup'));

-- ---------------------------------------------------------------------------
-- 3. Vehicles
-- ---------------------------------------------------------------------------
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  make text not null,
  model text not null,
  generation text,
  year integer not null check (year between 1950 and 2100),
  engine text not null,
  body_style text not null,
  current_mileage integer not null default 0 check (current_mileage >= 0),
  purchase_price numeric(12, 2) not null default 0 check (purchase_price >= 0),
  purchase_mileage integer not null default 0 check (purchase_mileage >= 0),
  current_estimated_value numeric(12, 2) not null default 0,
  depreciation_rate_per_km numeric(8, 4) not null default 0.30,
  paint_color text not null default '#0C0D10',
  paint_finish text not null default 'Gloss Metallic'
    check (paint_finish in ('Gloss Metallic', 'Satin Matte', 'Deep Pearl')),
  photo_url text,
  photo_path text,
  photo_framing jsonb not null
    default '{"positionY": 50, "studioMatch": true, "scale": 1, "offsetX": 0, "offsetY": 0}'::jsonb,
  applied_parts jsonb not null default '[]'::jsonb,
  catalog_id uuid references public.vehicle_catalog (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.vehicles
  add column if not exists generation text,
  add column if not exists photo_url text,
  add column if not exists photo_path text,
  add column if not exists purchase_mileage integer not null default 0,
  add column if not exists photo_framing jsonb not null
    default '{"positionY": 50, "studioMatch": true, "scale": 1, "offsetX": 0, "offsetY": 0}'::jsonb;

alter table public.vehicles drop constraint if exists vehicles_body_style_check;
alter table public.vehicles
  add constraint vehicles_body_style_check
  check (body_style in ('sedan', 'hatchback', 'coupe', 'suv', 'wagon', 'convertible', 'pickup'));

create index if not exists vehicles_user_id_idx on public.vehicles (user_id);

-- Existing rows kept a public or signed URL. Store the canonical path so every
-- device can resolve a fresh URL instead of an expiring token.
update public.vehicles
set photo_path = split_part(split_part(photo_url, '/vehicle-photos/', 2), '?', 1)
where photo_path is null
  and photo_url like '%/vehicle-photos/%';

comment on column public.vehicles.photo_path is
  'Permanent vehicle-photos object path. Never a blob URL or a signed URL token.';
comment on column public.vehicles.photo_url is
  'Public display URL; photo_path is canonical.';
comment on column public.vehicles.photo_framing is
  'Owner framing: positionY, studioMatch, scale, offsetX, offsetY.';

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
-- 7. Tuning parts (reference catalog, read-only)
-- ---------------------------------------------------------------------------
create table if not exists public.tuning_parts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null
    check (category in ('wheels', 'spoiler', 'exhaust', 'suspension', 'bodykit')),
  compatible_make text not null,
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
-- 8. Private document vault
-- ---------------------------------------------------------------------------
create table if not exists public.vehicle_documents (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  kind text not null default 'Document'
    check (kind in ('Insurance', 'Inspection', 'Registration', 'Invoice', 'Document')),
  size bigint not null default 0 check (size >= 0),
  storage_path text not null unique,
  uploaded_at timestamptz not null default now()
);

create index if not exists vehicle_documents_vehicle_idx
  on public.vehicle_documents (vehicle_id, uploaded_at desc);
create index if not exists vehicle_documents_user_idx
  on public.vehicle_documents (user_id);

-- ---------------------------------------------------------------------------
-- 9. New-user bootstrap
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
-- 10. Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.vehicle_catalog enable row level security;
alter table public.vehicles enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.fuel_logs enable row level security;
alter table public.trip_logs enable row level security;
alter table public.tuning_parts enable row level security;
alter table public.vehicle_documents enable row level security;

-- Profiles: owner only.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id and subscription_tier = 'free' and stripe_customer_id is null);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Clients may edit preferences only. Tier and Stripe identity are server-owned.
revoke update on public.profiles from anon, authenticated;
grant update (accepted_terms_at, cookie_preferences, fcm_token)
  on public.profiles to authenticated;
revoke update (subscription_tier, stripe_customer_id) on public.profiles
  from anon, authenticated;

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
  using (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()))
  with check (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()));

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
  using (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()))
  with check (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()));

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
  using (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()))
  with check (exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid()));

drop policy if exists "trips_delete_own" on public.trip_logs;
create policy "trips_delete_own" on public.trip_logs
  for delete to authenticated using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

-- Documents: owner, and the parent vehicle must also belong to the owner.
drop policy if exists "vehicle_documents_select_own" on public.vehicle_documents;
create policy "vehicle_documents_select_own" on public.vehicle_documents
  for select to authenticated
  using (
    auth.uid() = user_id
    and exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "vehicle_documents_insert_own" on public.vehicle_documents;
create policy "vehicle_documents_insert_own" on public.vehicle_documents
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "vehicle_documents_update_own" on public.vehicle_documents;
create policy "vehicle_documents_update_own" on public.vehicle_documents
  for update to authenticated
  using (
    auth.uid() = user_id
    and exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  )
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

drop policy if exists "vehicle_documents_delete_own" on public.vehicle_documents;
create policy "vehicle_documents_delete_own" on public.vehicle_documents
  for delete to authenticated
  using (
    auth.uid() = user_id
    and exists (select 1 from public.vehicles v where v.id = vehicle_id and v.user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- 11. Storage buckets and owner-folder policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vehicle-photos', 'vehicle-photos', true, 12582912,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 12582912,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents', 'documents', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760,
      allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

insert into storage.buckets (id, name, public)
values ('vehicle-media', 'vehicle-media', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('vehicle-models', 'vehicle-models', true)
on conflict (id) do nothing;

-- vehicle-photos (public bucket, writes confined to <user_id>/<vehicle_id>/)
drop policy if exists "vehicle_photos_select_own" on storage.objects;
create policy "vehicle_photos_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_photos_insert_own" on storage.objects;
create policy "vehicle_photos_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'vehicle-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_photos_update_own" on storage.objects;
create policy "vehicle_photos_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'vehicle-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_photos_delete_own" on storage.objects;
create policy "vehicle_photos_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- documents (private bucket)
drop policy if exists "documents_read_own" on storage.objects;
create policy "documents_read_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documents_insert_own" on storage.objects;
create policy "documents_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documents_update_own" on storage.objects;
create policy "documents_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documents_delete_own" on storage.objects;
create policy "documents_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- vehicle-media (private) and vehicle-models (public read)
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

drop policy if exists "vehicle_models_insert_own" on storage.objects;
create policy "vehicle_models_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'vehicle-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_models_delete_own" on storage.objects;
create policy "vehicle_models_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'vehicle-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 12. Guards: billing columns and photo ownership
-- ---------------------------------------------------------------------------
create or replace function public.guard_billing_columns()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.subscription_tier is distinct from old.subscription_tier
     or new.stripe_customer_id is distinct from old.stripe_customer_id then
    if coalesce(current_setting('role', true), '') <> 'service_role'
       and coalesce(auth.role(), '') <> 'service_role'
       and current_user <> 'service_role'
    then
      raise exception 'Billing fields can only be changed by the billing service'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_billing_columns on public.profiles;
create trigger profiles_guard_billing_columns
  before update on public.profiles
  for each row execute function public.guard_billing_columns();

drop trigger if exists profiles_guard_subscription_tier on public.profiles;

create or replace function public.guard_vehicle_photo_owner()
returns trigger
language plpgsql
security definer
set search_path = public, storage
as $$
begin
  if new.photo_url is not null and new.photo_url <> '' then
    if new.photo_url not like '%/vehicle-photos/%' then
      raise exception 'photo_url must point at the vehicle-photos bucket'
        using errcode = '42501';
    end if;
    if new.photo_url not like '%/' || new.user_id::text || '/' || new.id::text || '/%' then
      raise exception 'photo_url must live inside the owner vehicle folder'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists vehicles_guard_photo_owner on public.vehicles;
create trigger vehicles_guard_photo_owner
  before insert or update of photo_url on public.vehicles
  for each row execute function public.guard_vehicle_photo_owner();

-- ---------------------------------------------------------------------------
-- 13. Withdrawal requests: public insert only, no client read or update
-- ---------------------------------------------------------------------------
create table if not exists public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique
    check (reference ~ '^WD-[0-9]{8}-[A-Z0-9]{4,8}$'),
  full_name text not null
    check (char_length(btrim(full_name)) between 2 and 160),
  email text not null
    check (
      char_length(email) between 5 and 320
      and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    ),
  order_reference text not null
    check (char_length(btrim(order_reference)) between 1 and 200),
  status text not null default 'received'
    check (status in ('received', 'processing', 'completed', 'rejected')),
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists withdrawal_requests_created_idx
  on public.withdrawal_requests (created_at desc);

alter table public.withdrawal_requests enable row level security;

revoke all on public.withdrawal_requests from anon, authenticated;
grant insert (reference, full_name, email, order_reference)
  on public.withdrawal_requests to anon, authenticated;

drop policy if exists "withdrawal_insert_public" on public.withdrawal_requests;
create policy "withdrawal_insert_public" on public.withdrawal_requests
  for insert to anon, authenticated
  with check (status = 'received');

comment on table public.withdrawal_requests is
  'Insert-only durable log for EU 2023/2673 withdrawal declarations. No client read policy.';

-- ---------------------------------------------------------------------------
-- 14. Realtime cross-device sync
-- Full identity makes DELETE events identifiable; the client refetches the
-- whole garage and RLS still decides which rows are visible.
-- ---------------------------------------------------------------------------
alter table public.vehicles replica identity full;
alter table public.maintenance_logs replica identity full;
alter table public.fuel_logs replica identity full;
alter table public.trip_logs replica identity full;
alter table public.vehicle_documents replica identity full;

do $$
declare
  target text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach target in array array[
      'vehicles',
      'maintenance_logs',
      'fuel_logs',
      'trip_logs',
      'vehicle_documents'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = target
      ) then
        execute format('alter publication supabase_realtime add table public.%I', target);
      end if;
    end loop;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 15. Account erasure (GDPR Art. 17)
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth, storage
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  delete from storage.objects
  where bucket_id in ('vehicle-photos', 'vehicle-media', 'documents')
    and (storage.foldername(name))[1] = caller::text;

  -- Cascades through profiles, vehicles, logs and documents.
  delete from auth.users where id = caller;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

comment on function public.delete_my_account() is
  'Deletes the caller, their Storage objects and all cascading rows.';

-- ---------------------------------------------------------------------------
-- 16. Lifetime Pro access codes (server-verified, never in the bundle)
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  code_hash text not null,
  tier text not null default 'premium'
    check (tier in ('premium')),
  max_uses integer not null default 1 check (max_uses > 0),
  uses_count integer not null default 0
    check (uses_count >= 0 and uses_count <= max_uses),
  created_at timestamptz not null default now()
);

alter table public.promo_codes enable row level security;

-- Locked: no client can read hashes or write counters. Only the RPC below
-- touches this table, and it runs as the owner with RLS bypassed.
revoke all on public.promo_codes from anon, authenticated;

-- Founder code: 5 lifetime redemptions, stored only as a bcrypt hash.
insert into public.promo_codes (label, code_hash, tier, max_uses)
select 'founder-2026', extensions.crypt('founder2026', extensions.gen_salt('bf')), 'premium', 5
where not exists (select 1 from public.promo_codes where label = 'founder-2026');

-- The billing guard also accepts a transaction-scoped opt-in that only the
-- security-definer redemption routine sets, so direct client table updates
-- remain blocked by the column revokes and this trigger.
create or replace function public.guard_billing_columns()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.subscription_tier is distinct from old.subscription_tier
     or new.stripe_customer_id is distinct from old.stripe_customer_id then
    if coalesce(current_setting('carvia.billing_write', true), '') <> 'on'
       and coalesce(current_setting('role', true), '') <> 'service_role'
       and coalesce(auth.role(), '') <> 'service_role'
       and current_user <> 'service_role'
    then
      raise exception 'Billing fields can only be changed by the billing service'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.redeem_promo_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  caller uuid := auth.uid();
  probe text := lower(btrim(coalesce(p_code, '')));
  claim public.promo_codes%rowtype;
begin
  if caller is null then
    return jsonb_build_object('ok', false, 'message', 'Sign in to redeem an access code.');
  end if;
  if probe = '' then
    return jsonb_build_object('ok', false, 'message', 'Enter your access code.');
  end if;

  -- lower(btrim(...)) means mobile auto-capitalisation never breaks the code.
  select *
    into claim
    from public.promo_codes
   where code_hash = extensions.crypt(probe, code_hash)
     for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', 'That code is not recognised.');
  end if;

  if claim.uses_count >= claim.max_uses then
    return jsonb_build_object('ok', false, 'message', 'This code has been fully claimed.');
  end if;

  update public.promo_codes
     set uses_count = uses_count + 1
   where id = claim.id;

  perform set_config('carvia.billing_write', 'on', true);

  update public.profiles
     set subscription_tier = claim.tier,
         stripe_customer_id = 'lifetime_founder'
   where id = caller;

  if not found then
    insert into public.profiles (id, email, subscription_tier, stripe_customer_id)
    values (caller, coalesce(auth.jwt() ->> 'email', ''), claim.tier, 'lifetime_founder');
  end if;

  perform set_config('carvia.billing_write', 'off', true);

  return jsonb_build_object(
    'ok', true,
    'message', 'Lifetime Pro active',
    'tier', claim.tier,
    'remaining', claim.max_uses - claim.uses_count - 1
  );
end;
$$;

revoke all on function public.redeem_promo_code(text) from public, anon;
grant execute on function public.redeem_promo_code(text) to authenticated;

comment on table public.promo_codes is
  'Locked lifetime access codes. Hashes only; clients hold no grant and no policy.';
comment on function public.redeem_promo_code(text) is
  'Redeems a hashed promo code for auth.uid() and grants lifetime Premium.';

-- ---------------------------------------------------------------------------
-- 7. Fuel stations: shared prices and richer fuel logs
-- ---------------------------------------------------------------------------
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

alter table public.fuel_logs
  add column if not exists station_key text,
  add column if not exists fuel_type text,
  add column if not exists logged_at timestamptz not null default now(),
  add column if not exists odometer integer generated always as (mileage) stored;

create index if not exists fuel_logs_logged_at_idx
  on public.fuel_logs (vehicle_id, logged_at desc);
