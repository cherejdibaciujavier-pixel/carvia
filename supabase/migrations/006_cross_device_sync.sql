-- ---------------------------------------------------------------------------
-- Infricar 006 - cross-device cloud sync
-- Idempotent. Apply after 005_drop_legacy_3d.sql.
--
-- Adds the canonical photo path, the framing value, the private vault table
-- and Realtime publication for every table a signed-in garage renders.
-- ---------------------------------------------------------------------------

-- 1. Canonical photo path + per-vehicle framing -----------------------------
alter table public.vehicles
  add column if not exists photo_url text,
  add column if not exists photo_path text,
  add column if not exists photo_framing jsonb not null
    default '{"positionY": 50, "studioMatch": true, "scale": 1, "offsetX": 0, "offsetY": 0}'::jsonb;

comment on column public.vehicles.photo_path is
  'Permanent vehicle-photos object path. Never a blob URL or a signed URL token.';
comment on column public.vehicles.photo_url is
  'Stable public URL for display only; photo_path is canonical.';
comment on column public.vehicles.photo_framing is
  'Owner framing for the studio reveal: positionY, studioMatch, scale, offsetX, offsetY.';

-- Existing rows stored a public or signed URL. Keep the path so every device
-- can resolve a fresh URL instead of depending on an expiring token.
update public.vehicles
set photo_path = split_part(split_part(photo_url, '/vehicle-photos/', 2), '?', 1)
where photo_path is null
  and photo_url like '%/vehicle-photos/%';

-- 2. Private document vault metadata ---------------------------------------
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

alter table public.vehicle_documents enable row level security;

drop policy if exists "vehicle_documents_select_own" on public.vehicle_documents;
create policy "vehicle_documents_select_own" on public.vehicle_documents
  for select to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = auth.uid()
    )
  );

drop policy if exists "vehicle_documents_insert_own" on public.vehicle_documents;
create policy "vehicle_documents_insert_own" on public.vehicle_documents
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = auth.uid()
    )
  );

drop policy if exists "vehicle_documents_update_own" on public.vehicle_documents;
create policy "vehicle_documents_update_own" on public.vehicle_documents
  for update to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = auth.uid()
    )
  );

drop policy if exists "vehicle_documents_delete_own" on public.vehicle_documents;
create policy "vehicle_documents_delete_own" on public.vehicle_documents
  for delete to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.user_id = auth.uid()
    )
  );

-- 3. Private documents bucket + owner-folder Storage policies ---------------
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

-- 4. Realtime publication ---------------------------------------------------
-- Full identity makes DELETE events identifiable; the client always refetches
-- the full garage, so RLS still decides which rows are visible.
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

comment on table public.vehicle_documents is
  'Private vault attachments. storage_path points at the documents bucket; URLs are signed on demand.';
