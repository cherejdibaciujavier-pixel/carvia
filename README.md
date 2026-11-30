# Infricar

**Automotive intelligence cockpit** — predictive maintenance, real-time depreciation, smart fuel
logging, GPS trip detection and a cinematic garage built around a real photo of your own car.
Mobile-first PWA with an obsidian Porsche Digital / Audi Virtual Cockpit aesthetic.

- **Demo:** `/demo` — public, pre-populated with an Audi A3 Sedan 2.0 TDI and a SEAT Leon 1.5 TSI.
- **Production:** `/` + `/app` — real accounts start with a genuinely empty garage.

---

## Stack

| Layer | Choice |
| --- | --- |
| Core | React 18, Vite 5, TypeScript strict |
| Styling | Tailwind CSS, shadcn-style local primitives, Lucide icons |
| Motion | Framer Motion (`useScroll` / `useTransform` / `useSpring`), React Spring, `@use-gesture/react` |
| Media | Car-free H.264 studio loops in `public/media/higgsfield/` + owner photos |
| Backend | Supabase Auth + PostgreSQL + RLS + Storage |
| PWA / push | `vite-plugin-pwa`, Firebase Cloud Messaging |

There is **no WebGL, Three.js, GLB loader or 3D configurator** in the app. The showroom is a
composited photo stage, so the bundle stays light and every car is the owner's actual vehicle.

## Quick start

Requires Node 20+.

```bash
npm install
cp .env.example .env.local      # optional — the demo works with no keys
npm run dev                     # http://127.0.0.1:5173
```

Production checks:

```bash
npm run typecheck               # tsc --noEmit
npm run build                   # typecheck + vite build
```

### Environment

Every key in `.env.example` is optional. **In `vite dev` only**, without Supabase the app runs a
device-local auth/storage fallback so `/`, `/auth` and `/app` remain testable. A production build
without Supabase **fails closed**: local accounts are disabled and no tier can be self-granted
(opt in only with `VITE_ENABLE_LOCAL_AUTH=true` for an intentional preview build). Real deployment
should set:

```env
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

Firebase keys enable cross-platform background push; without them, alerts stay in-app/device-local.

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the migrations — SQL editor paste, or CLI:

   ```bash
   supabase link --project-ref <ref>
   supabase db push
   ```

   Apply all five idempotent migrations in order:
   - `001_initial_autolog.sql` — tables, indexes, `handle_new_user`, strict owner RLS, initial seeds.
   - `002_model_resolver_and_security.sql` — historical resolver/catalog columns plus the
     subscription-tier lockdown (column privileges + `guard_subscription_tier` trigger).
   - `003_expanded_vehicle_catalog.sql` — **96 make/model/generation/engine rows across 20
     manufacturers** (Audi, BMW, Mercedes-Benz, Volkswagen, SEAT, CUPRA, Škoda, Porsche, Toyota,
     Honda, Mazda, Hyundai, Kia, Ford, Renault, Peugeot, Dacia, Volvo, Nissan, Alfa Romeo).
   - `004_vehicle_photos.sql` — `vehicles.photo_url`, the public `vehicle-photos` bucket and
     owner-folder storage policies. It also guards `photo_url` so a vehicle can only point at
     `<user_id>/<vehicle_id>/…` inside that bucket.
   - `005_drop_legacy_3d.sql` — removes the unused `model_3d_*` columns and the retired resolver
     cache table.

   RLS is owner-only for profiles/vehicles/logs, public read-only for catalog. Clients can update
   only `accepted_terms_at`, `cookie_preferences` and `fcm_token` on their profile;
   `subscription_tier` is writable only by `service_role` (Stripe webhook), enforced by both a
   revoked column privilege and a trigger.

3. **Auth URLs:** Authentication → URL Configuration
   - Site URL: `https://your-domain.com`
   - Redirect URLs: `https://your-domain.com/app`, `http://localhost:5173/app`
4. Copy the project URL and anon key into `.env.local` (or Vercel env vars).

> `purchase_mileage` is an additional column beyond the base brief. It is required to compute
> `driven_km = current_mileage − purchase_mileage` for the value formula without immediately
> depreciating a car the moment it is onboarded.

## Vehicle photo pipeline

- **Onboarding:** the Add Vehicle dialog offers an optional photo; the file is uploaded after the
  vehicle row exists so the storage path can use its real id.
- **Garage:** the Garage tab and Vehicle Settings can replace or remove the photo immediately.
- **Processing:** `src/lib/vehiclePhoto.ts` reads the file (12 MB limit), resizes it to max 1800 px
  JPEG at quality 0.86, and uploads to `vehicle-photos/<user_id>/<vehicle_id>/photo-<timestamp>.jpg`.
- **Storage:** `vehicles.photo_url` stores the public object URL. Read access is public so the
  studio stage and shared screenshots load without signed-URL churn; writes are owner-folder only.
- **Presentation:** `VehiclePhotoStage` centers the car on a dark studio floor with spotlighting,
  a mirrored reflection, vignette blending and click-to-zoom inspection.
- **Fallback:** a dashed smoked-glass silhouette card with **Upload Your Car Photo** replaces the
  stage until a photo exists.
- **AI enhancement:** `enhanceVehiclePhoto` is an optional hook. No background-removal provider is
  connected; when one is configured, the returned image is re-prepared and staged like any upload,
  otherwise the original photo stays. Demo photos are local studio plates for the Audi A3 Sedan and
  SEAT Leon.

## Cinematic garage reveal

`GarageRevealStage.tsx` composites a car-free showroom loop, a sectional door plate and the owner's
photo:

- Landing: the section is pinned for `220vh`; `useScroll` / `useTransform` / `useSpring` map scroll
  progress to a `1 → 1.07` camera push and a door that slides up between 3% and 55%.
- 50–74%: the owner photo fades in and springs from `scale 0.94` to `1` while the HUD pills fade up.
- 62–84%: smoked-glass pills for vehicle, maintenance health, odometer and estimated value.
- Dashboard: opening the Garage tab plays the same reveal automatically over 1.4 s.
- The door is a CSS composite over `hero-showroom.mp4`; it is not a separate encoded clip. See the
  media note below.

## Firebase Cloud Messaging

1. Firebase console → Project settings → Cloud Messaging → Web Push certificates → generate key pair.
2. Fill `VITE_FIREBASE_*` and `VITE_FIREBASE_VAPID_KEY`.
3. `public/firebase-messaging-sw.js` receives its config through registration query params, so no
   secrets are committed. The browser must be HTTPS (or localhost) for service workers.

## Deploy to Vercel

```bash
npm i -g vercel
vercel
```

- Framework preset: **Vite** (auto-detected from `vercel.json`)
- Build command: `npm run build`
- Output directory: `dist`
- Add all `VITE_*` env vars per environment, then redeploy.
- `vercel.json` already adds SPA rewrites and long-lived asset caching.

Any static host works; `dist/` is fully static apart from Supabase and optional Firebase/Overpass
requests.

## Demo vs production isolation

| | `/demo` | `/app` |
| --- | --- | --- |
| Auth | none | Supabase session (local fallback without keys) |
| Data source | `src/lib/demo-seed.ts`, in-memory per visit | per-user Supabase rows + local cache |
| Initial vehicles | Audi A3, SEAT Leon | **zero** |
| Tier | Premium (full feature preview) | `free` by default, upgrade modal enforced |
| Banner | "Demo Mode – Exploring with sample data" + signup CTA | none |

Reference catalogs (`src/lib/catalog.ts`) are shared by both environments. Demo writes never touch
production storage or Supabase.

## Architecture

```
src/
├── App.tsx                     routes + providers + consent banner
├── main.tsx                    mount + service worker
├── lib/
│   ├── store.tsx               auth, dual-mode garage, Supabase write-through, freemium gate
│   ├── catalog.ts              generation-aware catalog loader + 25 tuning parts
│   ├── catalog-data.json       96 rows / 20 makes (shared by app + SQL generator)
│   ├── vehiclePhoto.ts         client resize, storage upload, optional enhancement hook
│   ├── bodyStyle.ts            custom-car body-style inference
│   ├── demo-seed.ts            isolated demo garage (2 cars, photos, logs, trips)
│   ├── depreciation.ts         estimateValue + 24-month series
│   ├── maintenance.ts          interval engine, health score, due labels
│   ├── fuel.ts                 L/100km, Haversine, Overpass station lookup
│   ├── telemetry.ts            speed-gated GPS trip + station detection
│   ├── consent.ts              GDPR consent + consent-gated affiliate cookie
│   └── notifications.ts        FCM token registration + local notifications
├── components/
│   ├── garage/                 photo stage, upload picker, scroll/mount reveal
│   ├── cockpit/                Overview, Maintenance, Fuel & Trips, Garage, Account
│   ├── showroom/               vehicle settings + insurance drawer
│   ├── effects/                TiltCard, VideoBackdrop, kinetic numbers
│   ├── charts/                 animated SVG area + fuel charts
│   ├── layout/                 floating header, vehicle switcher, bottom nav, demo banner
│   ├── legal/                  cookie banner
│   └── ui/                     glass primitives (button, dialog, tabs, toast…)
└── pages/                      Landing, Cockpit, Auth, Terms, Privacy, Cookies
supabase/
├── migrations/001_initial_autolog.sql
├── migrations/002_model_resolver_and_security.sql
├── migrations/003_expanded_vehicle_catalog.sql
├── migrations/004_vehicle_photos.sql
├── migrations/005_drop_legacy_3d.sql
public/media/higgsfield/        car-free MP4 loops + posters
public/media/garage/            sectional door plate
public/media/demo/              demo vehicle studio photos
prompts/higgsfield-prompts.md   generation prompts for a 1:1 media swap
```

## Media / Higgsfield

The Higgsfield generation integration was **not available** in this build session, so the three
requested new renders could not be produced. The app uses:

- `hero-showroom.mp4` — existing car-free obsidian showroom loop, also driven behind the CSS door
- `telemetry-drive.mp4` — existing car-free nocturnal light-trail loop
- `tuning-studio.mp4` — existing car-free material macro loop
- `garage-door-reveal.mp4` — **not present**; the reveal composites the empty showroom loop with
  `public/media/garage/garage-door.jpg` and a scroll-linked sectional-door animation. To use a real
  clip, generate it with `prompts/higgsfield-prompts.md`, save it at
  `public/media/higgsfield/garage-door-reveal.mp4`, and swap the video source in
  `GarageRevealStage.tsx`.

All loops are 1920×1080 H.264, silent, 8 s. The prompts explicitly exclude cars, people, text and
logos so any owner photo works inside the frame.

## Freemium enforcement

- **Free:** 1 vehicle, manual fuel/mileage logging, maintenance tracking, photo garage.
- **Premium:** unlimited vehicles, GPS/station detection, notifications, forecasting, full
  aerodynamic/suspension/exhaust tuning.

Enforcement lives in `GarageProvider` (`addVehicle`, `togglePart`, `registerDetectedTrip`) plus the
UI upgrade surfaces. **No billing provider is connected.** Cloud tiers are server-managed: the
client only updates `accepted_terms_at`, `cookie_preferences` and `fcm_token`, and the upgrade dialog
reports that checkout is not connected. In development without Supabase, the local test tier can be
activated; a production build without Supabase has no local auth at all.

## Verification

```bash
npm run typecheck   # zero errors, strict mode
npm run build       # zero errors, production bundle + PWA manifest/SW
```

The build produces `dist/`, `manifest.webmanifest`, `sw.js` and precaches the app shell plus the
cinematic posters. The loops are cached at runtime with range-request support.

## Known limitations

- GPS detection runs across cockpit tabs while the PWA is open, but remains foreground/app-shell
  only; mobile browsers can pause `watchPosition` in the background. The UI states this at the
  opt-in point.
- Overpass is a shared public API; lookups are throttled to once per minute and fail silently.
- Supabase Storage policies and the upload flow require a live project to exercise end-to-end; the
  migration and client code are present but were not run against a hosted database here.
