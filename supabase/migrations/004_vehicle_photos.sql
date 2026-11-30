-- ---------------------------------------------------------------------------
-- Infricar 004 — real owner vehicle photos
-- Idempotent. Apply after 003_expanded_vehicle_catalog.sql.
-- ---------------------------------------------------------------------------

alter table public.vehicles
  add column if not exists photo_url text;

comment on column public.vehicles.photo_url is
  'Public vehicle-photos Storage URL (or signed URL) for the owner''s real car photo.';

-- Public bucket so the studio can display the photo without a round trip for a
-- signed URL. Objects are still namespaced by user and vehicle.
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

-- Owners may only write inside `<user_id>/<vehicle_id>/...`.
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

-- Defence in depth: the vehicle row may only point at the owner's folder.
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
