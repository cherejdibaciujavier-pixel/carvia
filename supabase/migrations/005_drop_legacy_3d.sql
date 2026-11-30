-- ---------------------------------------------------------------------------
-- Infricar 005 — remove legacy 3D showroom schema
-- Idempotent. Apply after 004_vehicle_photos.sql.
--
-- The client no longer loads GLB assets or resolver functions. These columns
-- and the cache table were only used by the retired Three.js pipeline; owner
-- photos now live in vehicles.photo_url.
-- ---------------------------------------------------------------------------

alter table public.vehicles
  drop column if exists model_3d_url,
  drop column if exists model_3d_source;

alter table public.vehicle_catalog
  drop column if exists default_model_3d_url,
  drop column if exists model_3d_source;

drop table if exists public.vehicle_model_cache cascade;
