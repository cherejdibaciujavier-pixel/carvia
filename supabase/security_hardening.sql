-- ===========================================================================
-- Infricar security hardening
-- Idempotent. Apply after 005_drop_legacy_3d.sql.
--
-- Covers:
--   1. Row Level Security on every user-owned table
--   2. Owner-folder Storage policies for photos, media and documents
--   3. Insert-only withdrawal_requests for the public /withdraw form
--   4. Billing column lockdown (subscription_tier, stripe_customer_id)
--   5. delete_my_account() for GDPR erasure
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Billing columns and profile privileges
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists stripe_customer_id text;

-- Clients may edit preferences only. Tier and Stripe identity are server-owned.
revoke update on public.profiles from anon, authenticated;
grant update (accepted_terms_at, cookie_preferences, fcm_token)
  on public.profiles to authenticated;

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

-- ---------------------------------------------------------------------------
-- 2. Row Level Security: every user-owned table, owner only
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.maintenance_logs enable row level security;
alter table public.fuel_logs enable row level security;
alter table public.trip_logs enable row level security;
alter table public.vehicle_catalog enable row level security;
alter table public.tuning_parts enable row level security;
alter table public.vehicle_model_cache enable row level security;

-- Profiles ------------------------------------------------------------------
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

-- No delete policy on profiles: erasure runs through delete_my_account().

-- Vehicles ------------------------------------------------------------------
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

-- Child logs: owner reached through the parent vehicle.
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

-- Reference catalogs remain public read-only, with no client writes.
drop policy if exists "catalog_read_all" on public.vehicle_catalog;
create policy "catalog_read_all" on public.vehicle_catalog
  for select to anon, authenticated using (true);

drop policy if exists "tuning_parts_read_all" on public.tuning_parts;
create policy "tuning_parts_read_all" on public.tuning_parts
  for select to anon, authenticated using (true);

drop policy if exists "model_cache_read_all" on public.vehicle_model_cache;
create policy "model_cache_read_all" on public.vehicle_model_cache
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- 3. Storage: owner-folder isolation
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vehicle-photos',
  'vehicle-photos',
  true,
  12582912,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 12582912,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vehicle-media',
  'vehicle-media',
  false,
  12582912,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 12582912,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Private vault attachments: PDFs and images, owner only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760,
      allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

-- Vehicle photos: public read for the studio, owner-only writes.
drop policy if exists "vehicle_photos_read_all" on storage.objects;
create policy "vehicle_photos_read_all" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'vehicle-photos');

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

-- Private vehicle media: owner only, all operations.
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

drop policy if exists "vehicle_media_update_own" on storage.objects;
create policy "vehicle_media_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'vehicle-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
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

-- Private documents vault: owner only, all operations.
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

-- Defence in depth: a vehicle row may only point inside the owner folder.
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
-- 4. Withdrawal requests: public insert, no client read or update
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
-- 5. Account erasure RPC (Art. 17)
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

  -- Cascades through profiles, vehicles, maintenance, fuel and trip logs.
  delete from auth.users where id = caller;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

comment on function public.delete_my_account() is
  'Deletes the caller, their Storage objects and all cascading rows. Used by GDPR erasure.';
