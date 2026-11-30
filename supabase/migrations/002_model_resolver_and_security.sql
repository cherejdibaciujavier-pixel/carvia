-- ---------------------------------------------------------------------------
-- Infricar 002 — universal 3D model resolver + subscription hardening
-- Idempotent. Apply after 001_initial_autolog.sql.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 1. Catalog / vehicle columns for generations and model provenance
-- ---------------------------------------------------------------------------
alter table public.vehicle_catalog
  add column if not exists generation text not null default '',
  add column if not exists model_3d_source text
    check (model_3d_source in ('exact', 'catalog', 'sketchfab', 'class', 'custom'));

alter table public.vehicles
  add column if not exists generation text,
  add column if not exists model_3d_source text
    check (model_3d_source in ('exact', 'catalog', 'sketchfab', 'class', 'custom'));

-- Expand the body-style domains to every class GLB.
alter table public.vehicle_catalog drop constraint if exists vehicle_catalog_body_style_check;
alter table public.vehicle_catalog
  add constraint vehicle_catalog_body_style_check
  check (body_style in ('sedan', 'hatchback', 'coupe', 'suv', 'wagon', 'convertible', 'pickup'));

alter table public.vehicles drop constraint if exists vehicles_body_style_check;
alter table public.vehicles
  add constraint vehicles_body_style_check
  check (body_style in ('sedan', 'hatchback', 'coupe', 'suv', 'wagon', 'convertible', 'pickup'));

-- Legacy procedural URLs are no longer renderable. Clearing them lets the
-- resolver move to Tier 2 / Tier 3 instead of pointing at deleted geometry.
update public.vehicle_catalog
set default_model_3d_url = null
where default_model_3d_url like 'procedural://%';

update public.vehicles
set model_3d_url = null, model_3d_source = null
where model_3d_url like 'procedural://%';

-- ---------------------------------------------------------------------------
-- 2. Resolved model cache
--    Written by the resolve-car-3d-model Edge Function (service role).
-- ---------------------------------------------------------------------------
create table if not exists public.vehicle_model_cache (
  id uuid primary key default gen_random_uuid(),
  make text not null,
  model text not null,
  year integer,
  body_style text not null
    check (body_style in ('sedan', 'hatchback', 'coupe', 'suv', 'wagon', 'convertible', 'pickup')),
  resolved_url text not null,
  source text not null default 'sketchfab'
    check (source in ('sketchfab', 'exact', 'class', 'custom')),
  sketchfab_uid text,
  attribution text,
  license text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicle_model_cache_unique unique (make, model, year, body_style)
);

create index if not exists vehicle_model_cache_lookup_idx
  on public.vehicle_model_cache (lower(make), lower(model), body_style, year desc);

alter table public.vehicle_model_cache enable row level security;

drop policy if exists "model_cache_read_all" on public.vehicle_model_cache;
create policy "model_cache_read_all" on public.vehicle_model_cache
  for select to anon, authenticated using (true);

-- No insert/update/delete policy is intentional: only service_role writes.

-- ---------------------------------------------------------------------------
-- 3. Storage: public 3D models may be uploaded only into the caller's folder
-- ---------------------------------------------------------------------------
drop policy if exists "vehicle_models_insert_own" on storage.objects;
create policy "vehicle_models_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'vehicle-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "vehicle_models_update_own" on storage.objects;
create policy "vehicle_models_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'vehicle-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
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
-- 4. Subscription tier: client-write lockdown
--    - column privileges prevent UPDATE of subscription_tier
--    - a trigger rejects any tier change that is not service_role
--    - self-inserts may only be 'free'
-- ---------------------------------------------------------------------------
alter table public.profiles alter column subscription_tier set default 'free';

revoke update on public.profiles from anon, authenticated;
grant update (accepted_terms_at, cookie_preferences, fcm_token)
  on public.profiles to authenticated;

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id and subscription_tier = 'free');

create or replace function public.guard_subscription_tier()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if new.subscription_tier is distinct from old.subscription_tier then
    if coalesce(current_setting('role', true), '') <> 'service_role'
       and coalesce(auth.role(), '') <> 'service_role'
       and current_user <> 'service_role'
    then
      raise exception 'subscription_tier can only be changed by the billing service'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_subscription_tier on public.profiles;
create trigger profiles_guard_subscription_tier
  before update on public.profiles
  for each row execute function public.guard_subscription_tier();

-- Defence in depth: even a policy regression cannot expose the tier column.
revoke update (subscription_tier) on public.profiles from anon, authenticated;

comment on function public.guard_subscription_tier() is
  'Rejects client-side subscription_tier changes. Stripe webhooks use service_role.';
