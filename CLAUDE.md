# CLAUDE.md

Project handoff for **Infricar** (repository/package name `carvia`). Read this before changing code. It records what exists, why it was built this way, and what is still incomplete.

---

## 1. What this is

Infricar is a mobile-first automotive ownership PWA: predictive maintenance, purchase-price-driven depreciation, fuel logging with nearby station prices, GPS trip detection, a private document vault, a Resale Passport, tuning recommendations, and a cinematic garage built around a photo of the owner's actual car.

- Public demo: `/demo` (sample garage, two cars, Premium preview)
- Production: `/` marketing site, `/app` signed-in cockpit (starts with an empty garage)
- Live deployment: `https://carvia-psi.vercel.app`
- Repository: `cherejdibaciujavier-pixel/carvia`, branch `main`

The visual direction is obsidian Porsche Digital / Audi Virtual Cockpit: near-black surfaces, hairline borders, Proxima Nova, tabular figures, cyan/emerald/amber/crimson telemetry accents, and restrained motion. There is **no WebGL, Three.js, GLB loader or 3D configurator**. The showroom is a composited photo stage.

---

## 2. Non-negotiable conventions

These came from explicit product decisions. Do not silently undo them.

1. **No invented money.** `purchase_price = 0` means "not entered". Never substitute a default or placeholder (a hardcoded `2000` used to leak into valuations and was removed). With no price, show `—` for value, depreciation, true cost, monthly cost and value retention, plus a one-tap **Set purchase price** action that opens the vehicle edit dialog.
2. **Purchase price is explicit.** It is collected in onboarding and the Add Vehicle dialog, editable any time in `VehicleDetailsDialog`, and stored in `public.vehicles.purchase_price`. Helper copy explains it drives realistic value and depreciation.
3. **Purchase odometer is a separate concept.** `purchase_mileage` (mileage at purchase) is optional and defaults to the current odometer, so driven distance starts at `0 km` for a newly added car. `driven_km = current_mileage - purchase_mileage`, floored at 0.
4. **Keys stay stable.** Keep the repository/project name `carvia`, the `carvia.*` and newer `infricar.*` localStorage keys, the `carvia_*` cookies, the IndexedDB `carvia-photos`, and the service worker cache names. Renaming them loses user data.
5. **Brand is Infricar.** User-facing strings, metadata, PWA manifest and legal pages say Infricar. Internal identifiers and some legacy copy still say CarVia (for example the Resale Passport masthead, which is a known inconsistency).
6. **Copy style.** No em-dashes in user-facing product copy. Calm, concrete, no hype. Do not claim appraisals: the valuation is explicitly "modelled, not an appraisal".
7. **Money and units.** EUR, `Intl.NumberFormat` through `src/i18n/format.ts`. Distances in km, economy in L/100 km, fuel price to three decimals.
8. **Never trust the client for entitlements.** `subscription_tier` is server-owned (column revoke + trigger). Promo codes are verified by a database RPC, never in the bundle.

---

## 3. Technology stack

| Layer | Choice |
| --- | --- |
| UI | React 18.3, React DOM, TypeScript 5.6 strict |
| Build | Vite 5.4, `@vitejs/plugin-react`, target ES2022 |
| Styling | Tailwind CSS 3.4, PostCSS, Autoprefixer, local shadcn-style primitives, Lucide icons |
| Motion | Framer Motion 11 (`useScroll`/`useTransform`/`useSpring`), `@react-spring/web`, `@use-gesture/react` |
| Routing | React Router 6.27 (BrowserRouter, lazy routes) |
| Backend | Supabase: Auth, Postgres, RLS, Storage, Realtime, RPC |
| Push / PWA | `vite-plugin-pwa` (Workbox autoUpdate), Firebase Cloud Messaging 10 |
| Utilities | `clsx`, `tailwind-merge`, `class-variance-authority` |
| Hosting | Vercel static Vite build with SPA rewrites and security headers |

There is no test runner, linter config or formatter config in the repo. Verification is `tsc` plus `vite build`. No CSS-in-JS, no state library: React context only.

Required runtime for development: Node 20+ (verified on Node 20.20.2, npm 10.8.2).

---

## 4. Repository map

```
index.html                  Title, OG/Twitter metadata, Proxima Nova stylesheet
vite.config.ts              React, PWA manifest/Workbox, @ alias, manual chunks
tailwind.config.js          Palette, fonts, shadows, keyframes
vercel.json                 SPA rewrite, CSP and security headers, immutable assets
.env.example                Every environment key (no values)
src/
  main.tsx                  Providers: ErrorBoundary > I18n > Router > App
  App.tsx                   Route table, IntroSplash, cookie notice, ScrollToTop
  index.css                 Design tokens, glass, numeric figures, ranges, reduced motion
  pages/                    Landing, Cockpit, Auth, Legal (4 pages), Withdraw, NotFound
  routes/                   AuthRoute, CockpitRoutes (live/demo provider stacks)
  components/
    layout/                 AppShell (tab shell + bottom nav), TopBar, VehicleSwitcher
    cockpit/                OverviewTab, MaintenanceTab, FuelTripsTab, GarageTab, AccountTab
    garage/                 GarageRevealStage, VehiclePhotoStage, VehiclePhotoPicker, FramingOverlay
    vehicle/                AddVehicleDialog, VehicleDetailsDialog, MileageDialog
    onboarding/             FirstVehicleOnboarding, EmptyGarage
    fuel/                   FuelDialog, StationPicker, StationPrompt
    maintenance/            MaintenanceDialog
    documents/              DocumentsVault
    passport/               ResalePassportDialog
    showroom/               VehicleSettingsDialog, InsuranceDrawer
    billing/                UpgradeModal (+ provider), AccessCodeForm
    account/                DataRightsCard
    effects/                SeamlessLoopVideo, AmbientVideo, VideoBackdrop, AnimatedNumber, TiltCard
    charts/                 AreaChart, FuelTrendChart (hand-built SVG)
    i18n/                   LanguageSwitcher
    legal/                  CookieNotice
    system/                 ErrorBoundary, CockpitSkeleton
    brand/                  Logo
    ui/                     button, card, dialog, input, select, switch, slider, tabs,
                            progress, badge, tooltip, toast, money
  lib/
    store.tsx               AuthProvider + GarageProvider, all mutations and sync
    types.ts                Domain types
    supabase.ts             Client (null when unconfigured)
    entitlements.ts         Tier flags and hard limits
    plans.ts                Marketing feature lists and comparison matrix
    depreciation.ts         Value model and 24-month series
    maintenance.ts          Interval engine, health score, due labels
    fuel.ts                 Consumption, Haversine, legacy 80 m station lookup
    fuelStations.ts         5 km station discovery, price chain, price reporting
    telemetry.ts            GPS trip and station detection hook
    notifications.ts        FCM registration, token handoff, local notifications
    documents.ts            Private vault CRUD + signed URLs
    resalePassport.ts       Print-ready standalone HTML passport
    exportCsv.ts            Safe UTF-8 CSV (formula-injection guarded)
    spend.ts                Current-month direct spend
    billing.ts              Stripe Checkout call and setup messaging
    promo.ts                Lifetime access code RPC
    consent.ts              Consent store, affiliate attribution cookie
    dataRights.ts           GDPR export archive
    withdrawal.ts           EU withdrawal declaration + receipt
    legal.ts                Operator identity, processors, storage inventory
    photoFraming.ts         Per-vehicle framing (local mirror + cloud sync)
    photoIngest.ts          Normalise + upload owner photo
    vehiclePhoto.ts         Legacy prepare/upload helpers, URL resolution, deletion
    demoPhotoStore.ts       Demo photos in IndexedDB
    fileSafety.ts           Upload allowlists and byte ceilings
    catalog.ts              Catalog selectors, 25 tuning parts, paint swatches
    catalog-data.json       96 catalog rows, 20 manufacturers
    demo-seed.ts            Demo garage (Audi A3, SEAT Leon)
    bodyStyle.ts            Custom-car body style inference
    utils.ts                cn, ids, dates, locale-aware formatters
    pwa.ts                  Service worker registration
    introSplash.ts          Session flag + replay event
    ambientVideos.ts        Ambient video preference + reduced motion
supabase/
  migrations/001..008       Incremental, idempotent schema
  security_hardening.sql    RLS, Storage policies, withdrawal log, erasure RPC
  SETUP_ALL.sql             Consolidated fresh-install script (canonical)
  config.toml
scripts/generate-catalog-migration.mjs
prompts/higgsfield-prompts.md
public/media/higgsfield/    Car-free MP4 loops + posters
public/media/garage/        Sectional door plate
public/media/demo/          Demo studio photos
public/firebase-messaging-sw.js
```

---

## 5. Routes

| Path | Component | Notes |
| --- | --- | --- |
| `/` | `LandingPage` | Marketing, intro splash, pricing, legal links |
| `/demo` | `DemoCockpitRoute` | Auth provider + demo GarageProvider, Premium by default |
| `/auth` | `AuthRoute` | Sign in / sign up, `?mode=signup` |
| `/app` | `LiveCockpitRoute` | Redirects to `/auth` without a session |
| `/terms`, `/privacy`, `/cookies`, `/legal-notice` | `LegalPages` | Shared renderer |
| `/withdraw` | `WithdrawPage` | Public EU withdrawal declaration |
| `*` | `NotFoundPage` | |

Cockpit tabs live in the query string: `/app?tab=overview|maintenance|fuel|garage|account`. `tab=studio` is accepted as an alias for `garage`. The app pushes tab changes with `replace: true`.

Provider stack:

```
ErrorBoundary
  I18nProvider
    BrowserRouter
      ScrollToTop + IntroSplash + Routes + CookieNotice
```

`live` route: `AuthProvider > ToastProvider > [auth gate] > GarageProvider(mode=live) > UpgradeProvider > CockpitPage`.
`demo` route: `AuthProvider > ToastProvider > GarageProvider(mode=demo) > UpgradeProvider > CockpitPage`.

---

## 6. State, auth and sync

### Auth (`AuthProvider`)

- Supabase session when `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` exist (`supabase.ts` returns `null` otherwise).
- Without Supabase, device-local accounts are allowed **only** in `import.meta.env.DEV` or with `VITE_ENABLE_LOCAL_AUTH=true`. A production build without Supabase fails closed: no local accounts, no self-granted tier.
- `loadProfile` reads `profiles`, then upserts a `free` row if missing.
- Client-writable profile columns: `accepted_terms_at`, `cookie_preferences`, `fcm_token`. Tier is refused client-side and blocked server-side.
- Sign-up passes `accepted_terms_at` in user metadata; the `handle_new_user` trigger copies it.
- `deleteAccount()` calls the `delete_my_account` RPC, then clears device caches (`carvia.garage.v1.<id>`, local session, `carvia.cloud-documents.v1`, framing keys, local accounts).
- Cookie consent is stored locally first, then reconciled into `profile.cookie_preferences` by newest `updated_at`.

### Garage (`GarageProvider`)

- `mode` is `demo` or `live`. Demo state is in memory (fresh per visit) plus IndexedDB photos. Demo never writes to Supabase.
- Live reads the per-user cache first (`carvia.garage.v1.<user-id>`), then refreshes four tables in parallel. A failed refresh keeps the last good garage and sets `syncStatus = offline`.
- Writes are optimistic: local state updates immediately, then a Supabase write runs through `runCloud`, which drives the `synced | syncing | offline` pill.
- Cross-device convergence: one Realtime channel (`carvia-garage-<uid>`) on `vehicles`, `maintenance_logs`, `fuel_logs`, `trip_logs`, `vehicle_documents`, debounced 400 ms into a full refresh. Focus, `online` and `visibilitychange` refreshes are throttled to once per 8 s.
- Framing writes are debounced 450 ms into `vehicles.photo_framing`; `pendingFramingRef` prevents a cloud echo from overwriting an in-flight local value.
- Derived fields: `current_estimated_value` is recomputed client-side on every read/write (`estimateValue`). Treat the stored column as a cache, not truth.
- Missing `purchase_mileage` on legacy rows falls back to `current_mileage`, so old cars are not shown as over-driven.

### Demo isolation

| | `/demo` | `/app` |
| --- | --- | --- |
| Auth | none | Supabase session |
| Data | `demo-seed.ts`, in memory | per-user rows + local cache |
| Vehicles | Audi A3 Sedan, SEAT Leon | zero until onboarding |
| Tier | Premium (switchable to Free) | `free` by default |
| Banner | demo top bar + signup CTA | none |

Demo tier is remembered in `carvia.demo.tier.v1`.

---

## 7. Feature inventory

### Marketing and shell

- Landing page with launch intro film, hero video parallax, a 400vh pinned "showroom" stage with four scroll chapters, the garage-door reveal, three ownership pillars with live demo data, a studio/tuning band, a telemetry band, pricing, final CTA and footer.
- Header: brand wordmark, section anchors, language switcher, live demo link, Start free. Transparent until 8 px of scroll, then a hairline border.
- Cookie banner with granular consent, reopenable from the footer and Account tab. Affiliate attribution cookie is only written when marketing consent is granted.
- Full legal surface: Legal Notice, Terms, Privacy, Cookies, plus a standalone withdrawal page with reference generation (`WD-YYYYMMDD-XXXXXX`), insert-only `withdrawal_requests` row, and a downloadable text receipt.

### Auth and account

- Email/password sign in and sign up, email confirmation message path, device-only fallback in development.
- Account tab: plan card, language, access code, garage list (activate/remove), push toggle, ambient video toggle, cookie preferences, data rights card (GDPR export and erasure), legal links.
- Empty state on `/app` opens `FirstVehicleOnboarding` once per user (`carvia.onboarding.v1.<uid>`).

### Vehicle catalog and garage

- 96 catalog rows across 20 makes in `catalog-data.json`, mirrored by migration 003. Cascading Make > Model > Generation > Year > Engine, plus a "Custom / Any Other Car" path with free-text make/model/engine and inferred body style.
- First-run onboarding is a three-step wizard: vehicle details plus purchase price/odometer, photo upload, then framing.
- Add Vehicle dialog: catalog or custom, optional photo, current odometer, purchase price with locale-correct currency affix, purchase odometer, paint swatch, finish, and advanced overrides (body style, depreciation €/km).
- Vehicle details dialog (also the "Set purchase price" destination): engine, current odometer, purchase price, purchase odometer. Validates price >= 0 and purchase mileage <= current mileage.
- Mileage dialog with a live value preview that shows `—` when unpriced.
- Vehicle settings dialog: photo replacement/removal, Studio Match on/off, framing guidance and CSV export (untranslated, see gaps).
- Delete vehicle removes the row (cascade logs) and the owner's Storage folders.

### Photo garage and reveal

- One normalized JPEG per vehicle (max edge 2000 px, quality 0.86, EXIF orientation baked in), uploaded to the public `vehicle-photos` bucket at `<user_id>/<vehicle_id>/<timestamp>-photo.jpg`. Demo photos go to IndexedDB.
- `GarageRevealStage`: composites a car-free showroom loop, a sectional door plate and the owner photo. Scroll mode scrubs the door clip; play mode runs it once at 1.25x. The photo is gated on the real video position, not just scroll progress. Replay button.
- `VehiclePhotoStage`: spotlight wash, wet-floor reflection, vignette, portrait backdrop blur, pointer-anchored zoom (1x to 2.5x), and an upload silhouette when empty.
- `GarageFramingOverlay`: drag/scale/vertical position plus Studio Match grade, persisted per vehicle (cloud for live, localStorage for demo).
- Fallback is a dashed smoked-glass card with "Upload Your Car Photo"; copy is English-only in the stage.

### Depreciation and value

- Formula, floor and series are documented in section 9.
- Overview shows odometer, estimated value (or `—`), health score, consumption, direct monthly spend, true cost (Pro), live value (Pro), 12-month projection, retention, and a 24-month area chart (history + projection; projection is Pro-only).
- Unpriced vehicles render a dashed "Purchase price" card with helper copy and a Set purchase price button instead of a chart.
- "Monthly cost" and "True cost" are `—` without a price; the blurred Pro upsell also shows `—`, never a fake number.
- Account garage list shows `—` for estimated value when unpriced.

### Maintenance

- Five interval rules, per-rule health, overall health score, due labels, alert list, full schedule with Log buttons, and service history.
- Logging a service computes `next_due_mileage` (rounded up to 500) and `next_due_date` from the rule, and advances the odometer if the service mileage is higher.
- Top bar bell lists due-soon/overdue services; a local notification fires at most once per vehicle per day when permission is granted.
- Push alerts opt-in lives in Maintenance and Account.

### Fuel, stations and trips

- Fuel dialog: amount paid, price per litre and litres stay in sync (last edited field wins), station picker, station name, fuel grade (diesel / 95 / 98 / LPG, guessed from the engine and remembered), odometer, date, full-tank switch, live total and full-to-full consumption preview.
- Station discovery: GPS once per open, 5 km radius, sorted by distance, with per-station price and a source badge (`live`, `community`, `average`).
- Saving a refuel reports the paid price to `fuel_station_prices` when the station came from the picker and a user is signed in.
- Fuel & Trips tab: consumption, 30-day spend, distance owned, average price, consumption/price chart, refuel history, detected trips with Add/Dismiss, GPS status (idle/listening/trip/error), live speed and trip distance.
- GPS telemetry: foreground/installed-PWA only, opt-in, Pro-only. Starts above 22 km/h, closes after 3 minutes below 3 km/h, minimum 0.3 km, ignores jumps over 2 km per fix. While stationary it polls Overpass for a station within 80 m (at most once per minute) and shows a refuel prompt.
- Confirming a trip adds its distance to the odometer and revalues the car.

### Documents vault

- Free tier: 3 cloud files per vehicle. Pro: unlimited. The limit counts only original attachments; logs and text never consume a slot.
- Live: private `documents` bucket plus a `vehicle_documents` row per file, owner-folder policies, 10 MB limit, PDF/JPEG/PNG/WebP allowlist enforced in `fileSafety.ts`. Downloads use a 300 s signed URL opened inside the click gesture.
- Demo: metadata plus an in-memory file entry; demo seed starts with three files so the limit is testable.

### Resale Passport, export and data rights

- `buildResalePassportHtml` produces a standalone A4 print document: masthead, reference, owner photo, identity, value/retention, mileage timeline, service table, fuel/service spend. Buyer Privacy Mode masks prices, notes and purchase price. Pro gates PDF export and privacy mode; Free gets a watermarked preview dialog.
- CSV export: one flat UTF-8 (BOM) sheet, fuel then maintenance, CRLF, formula-injection guard. Pro only.
- GDPR export: `carvia.gdpr-export.v1` JSON with account, consent, vehicles and their logs/documents. Erasure through `delete_my_account`.

### Tuning and insurance

- 25 tuning parts, matched by make + model (or `All`) + year, grouped into wheels, rear aero, exhaust and bodykit. Wheels are free; other categories are Pro. Selecting a part is a local/cloud `applied_parts` write and a build-cost summary. Buy links record affiliate attribution only with marketing consent.
- Insurance drawer models indicative premiums from body style, age and value, and is a partner-offer surface (see known bug).

### Monetization

- Free: 1 vehicle, 3 vault files, all logging, maintenance, photo garage, Resale Passport preview (watermarked), direct spend.
- Pro: €4.99/month or €39/year (€3.25/month equivalent, "save 35%"), unlimited vehicles and vault, PDF passport, Buyer Privacy Mode, depreciation analytics, CSV export.
- Entitlements are read through `entitlementsFor(tier)` flags, never by comparing tier strings in UI code.
- Stripe Checkout is wired from the client (`billing.ts` calls `stripe-checkout` with the public price ID and a bearer token). The Edge Function itself is **not in this repository**; without price IDs the modal explains the setup instead of pretending to charge.
- Lifetime access codes are redeemed through `redeem_promo_code`. The consolidated SQL seeds a `founder-2026` code (5 uses) as a bcrypt hash; the plaintext lives only in `SETUP_ALL.sql` for the operator.

### PWA, push and media

- Manifest: Infricar, standalone, portrait, `#050507`, four icons, two shortcuts (`/app?tab=garage`, `/demo`).
- Workbox precaches the shell and posters; media loops are `CacheFirst` with range requests in `carvia-cinema`. `firebase-messaging-sw.js` is excluded from precache.
- FCM worker is registered at `/firebase-cloud-messaging-push-scope/` so it can never replace the Workbox worker at `/`. Its config arrives through query params; no secrets in the file. The page hands the token to the worker (`SAVE_FCM_TOKEN`) so the worker can persist it with the user's session.
- Notification permission is latched: once granted, the Account switch stays on and the token is refreshed silently.
- Ambient video preference in `carvia.ambient-videos.v1`, default on, forced off when the OS asks for reduced motion. Only the active tab mounts its clip; the poster is used instead when videos are off.

---

## 8. Internationalization

- 20 locales in `src/i18n/locales/`: en, ro, es, de, fr, it, pt, nl, pl, uk, ru, tr, ar, zh, ja, ko, sv, el, cs, hu. Arabic is RTL (`RTL_LOCALES`); `document.documentElement.dir` is set from it.
- `I18nProvider` detects from `infricar.locale.v1`, then `navigator.languages`, falling back to English. Locale is also saved to `profile.cookie_preferences.locale` so it follows the account.
- `Dict` covers: name, tagline, nav, actions, plan, upgrade, service, units, language, purchase, fuel, vehicles plural forms. Each locale uses native automotive vocabulary (for example ITP/ITV/МОТ equivalents and local fuel brands in placeholders).
- `format.ts` holds a module-level active locale so `utils.ts` formatters stay synchronous. It provides number, currency, cents, distance, price/litre, station distance, economy, date/time, month label, plural selection, and `currencyAffix()` for input adornments.
- Scope is partial by design so far: nav, purchase fields, the fuel dialog and core actions are translated; much cockpit body copy, the landing page, legal prose, validation messages, `VehicleSettingsDialog`, `InsuranceDrawer`, garage stage and trip/service labels remain English.

---

## 9. Domain rules and formulas

### Depreciation (`src/lib/depreciation.ts`)

```
hasPurchasePrice  = finite(purchase_price) && purchase_price > 0
baselineMileage   = purchase_mileage > 0 ? purchase_mileage : current_mileage
drivenKm          = max(0, mileage - baselineMileage)
ageFactor         = 1 + max(0, (currentYear - year) - 1) * 0.04
estimateValue     = round(clamp(purchase_price
                           - drivenKm * rate_per_km * ageFactor,
                         purchase_price * 0.08, purchase_price))
```

- No purchase price returns `0` and callers must render `—`.
- At `0 km` driven, value equals the purchase price exactly.
- Floor is 8% of purchase price; value never exceeds purchase price.
- `depreciationSeries`: 12 monthly points walking mileage backwards (1200 km/month), then 12 forward, `projected: true`. Empty without a price.
- `monthlyCostOfOwnership`: `14,400 km/year * rate * ageFactor / 12`, 0 without a price.

### Maintenance (`src/lib/maintenance.ts`)

| Service | km | months |
| --- | --- | --- |
| Engine Oil & Filter | 15,000 | 12 |
| Air & Cabin Filters | 30,000 | 24 |
| Brake Pads & Fluid | 40,000 | 24 |
| Timing Belt / Chain | 120,000 | 60 |
| Periodic Technical Inspection (ITP/ITV) | 30,000 | 24 |

- No history: baseline is the current odometer and due is the next interval rounded up to 1000 km. Such a car keeps 100 health until within 15% of its window, so a new car does not look neglected.
- `health = min(kmHealth, dayHealth)`; overdue forces 0; due-soon is clamped to 55..78; healthy is at least 85. Overall score is the mean, clamped 0..100.
- Due-soon thresholds: 1000 km or 14 days.

### Fuel (`src/lib/fuel.ts`)

- Consumption is computed only between consecutive full tanks more than 20 km apart: `L / km * 100`.
- `estimatedRangeKm` assumes a 50 L tank unless told otherwise.
- `spendInLastDays` filters by calendar `date`.

### Station prices (`src/lib/fuelStations.ts`)

1. Reverse-geocode the country once per ~1 km cell (Nominatim, cached in `infricar.geo.country.v1`).
2. Spain: official ministry feed, filtered client-side to 5 km. Field names: `ListaEESSPrecio`, `IDEESS`, `Rótulo`, `Latitud`, `Longitud (WGS84)`, `Precio Gasoleo A`, `Precio Gasolina 95 E5`, `Precio Gasolina 98 E5`, and LPG under `Precio Gases licuados del petróleo` (older labels kept as fallbacks).
3. Elsewhere (or if Spain returns nothing): Overpass `amenity=fuel` within 5 km.
4. Community prices from `fuel_station_prices` in a ±0.06° box: exact station row wins, otherwise the box mean, otherwise `REGIONAL_AVERAGE_EUR` (diesel 1.55, 95 1.62, 98 1.74, LPG 0.98). The badge always states which one it is.
5. Saving a refuel upserts `(station_key, fuel_type)` with the paid price and reporter id.

### GPS telemetry (`src/lib/telemetry.ts`)

- Start > 22 km/h; stop < 3 km/h for 3 minutes; minimum trip 0.3 km; reject fixes implying > 2 km jump; station radius 80 m; station lookup at most once per 60 s.
- Foreground only. The UI says so explicitly.

### Entitlements (`src/lib/entitlements.ts`)

```
free: maxVehicles 1, maxCloudFiles 3
pro:  Infinity, Infinity
pro pricing: 4.99 monthly, 39 annual, 3.25 annual-monthly, 35% saving
```

---

## 10. Database and Supabase

Project ref used during development: `nyrebgstagfckkdhjhxx` (apply migrations to whatever project the deployment uses).

### Install paths

- **Canonical fresh install:** run `supabase/SETUP_ALL.sql` once in the SQL editor. It creates everything, including promo codes and fuel stations, and drops the older tier trigger so promo redemption can work.
- **Incremental path:** `001` through `008` in order, plus `security_hardening.sql`.
  - Apply `security_hardening.sql` **before** `005_drop_legacy_3d.sql`, or its unguarded `alter table public.vehicle_model_cache` statement will fail because `005` drops that table.
  - `002` installs `profiles_guard_subscription_tier`, which does **not** honour the `carvia.billing_write` opt-in used by `redeem_promo_code`; `SETUP_ALL` replaces this arrangement. If you use the incremental path, verify promo redemption with a test code.

### Tables

| Table | Key columns | Ownership |
| --- | --- | --- |
| `profiles` | `id` (= auth user), `email`, `subscription_tier` (`free`/`premium`), `accepted_terms_at`, `cookie_preferences` jsonb, `fcm_token`, `stripe_customer_id`, `created_at` | owner read; client may update terms, cookie prefs, fcm token only |
| `vehicle_catalog` | `make`, `model`, `generation`, `year_start/end`, `engine`, `body_style`, `base_depreciation_rate_per_km` | public read |
| `vehicles` | `user_id`, make/model/year/engine/body_style, `generation`, `current_mileage`, `purchase_price`, `purchase_mileage`, `current_estimated_value`, `depreciation_rate_per_km`, `paint_color`, `paint_finish`, `applied_parts` jsonb, `catalog_id`, `photo_url`, `photo_path`, `photo_framing` jsonb, `created_at` | owner-only CRUD |
| `maintenance_logs` | `vehicle_id`, `service_type`, `cost`, `mileage_at_service`, `date`, `next_due_mileage`, `next_due_date`, `notes` | via owned vehicle |
| `fuel_logs` | `vehicle_id`, `liters`, `price_per_liter`, `total_cost`, `mileage`, `station_name`, `station_key`, `fuel_type`, `location_coords`, `is_full_tank`, `date`, `logged_at`, generated `odometer` | via owned vehicle |
| `trip_logs` | `vehicle_id`, `start_time`, `end_time`, `detected_distance_km`, `status` | via owned vehicle |
| `tuning_parts` | name, category, compatibility, price, supplier, affiliate URL, mesh identifier | public read (client uses the local catalog) |
| `vehicle_documents` | `vehicle_id`, `user_id`, `name`, `kind`, `size`, `storage_path` unique, `uploaded_at` | owner + owned vehicle |
| `withdrawal_requests` | `reference` (`WD-…`), `full_name`, `email`, `order_reference`, `status`, timestamps | insert-only for everyone; no client read |
| `promo_codes` | `label`, `code_hash` (bcrypt), `tier`, `max_uses`, `uses_count` | locked; only definer RPC touches it |
| `fuel_station_prices` | `station_key`, name, brand, `fuel_type`, `price_per_liter`, `lat`, `lng`, `reported_by`, timestamps | public read; signed-in insert/update as reporter |

`vehicles.applied_parts` is an array of `{ part_id, category, name, price, mesh_3d_identifier, installed_at }`. The mesh identifier is retained for future visual work; nothing renders 3D today.

### Storage buckets

| Bucket | Public | Limit | Use |
| --- | --- | --- | --- |
| `vehicle-photos` | yes | 12 MB, JPEG/PNG/WebP | owner car photos, path `<uid>/<vehicle_id>/…` |
| `documents` | no | 10 MB, PDF/JPEG/PNG/WebP | vault attachments, owner-folder only, signed URLs |
| `vehicle-media` | no | 12 MB images | legacy private media |
| `vehicle-models` | yes | none | legacy 3D models, unused |

### Functions and triggers

- `handle_new_user()` on `auth.users` insert: creates/updates the profile, copying `accepted_terms_at` from metadata.
- `guard_subscription_tier()` / `guard_billing_columns()`: reject tier or Stripe identity changes unless `service_role` (the `SETUP_ALL` variant also accepts the transaction-scoped `carvia.billing_write` flag).
- `guard_vehicle_photo_owner()`: `photo_url` must point into `vehicle-photos` and into `<user_id>/<vehicle_id>/`.
- `redeem_promo_code(p_code)`: lower/trim, bcrypt compare under `FOR UPDATE`, enforce `max_uses`, increment, set tier to premium and `stripe_customer_id = 'lifetime_founder'`, return `{ok, message, tier, remaining}`.
- `delete_my_account()`: deletes the caller's Storage objects, then `auth.users` (cascades).
- Realtime publication includes `vehicles`, `maintenance_logs`, `fuel_logs`, `trip_logs`, `vehicle_documents`, all with `replica identity full`.

### Client access rules

- Every private query is scoped by RLS to `auth.uid()`; no query takes a user id from the client as authority.
- Missing tables or RPCs degrade with human messages ("apply supabase/SETUP_ALL.sql") rather than crashing.
- Storage paths are canonical; public URLs are derived for display so a signed token is never persisted.

---

## 11. Environment variables

Copy `.env.example` to `.env.local`. Never commit values. All are optional for `/demo`.

| Name | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key (public) |
| `VITE_FIREBASE_API_KEY` | FCM web config |
| `VITE_FIREBASE_AUTH_DOMAIN` | FCM web config |
| `VITE_FIREBASE_PROJECT_ID` | FCM web config |
| `VITE_FIREBASE_STORAGE_BUCKET` | FCM web config |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | FCM web config |
| `VITE_FIREBASE_APP_ID` | FCM web config |
| `VITE_FIREBASE_VAPID_KEY` | Web Push certificate key pair |
| `VITE_STRIPE_PRICE_MONTHLY` | Public Stripe price ID, monthly |
| `VITE_STRIPE_PRICE_ANNUAL` | Public Stripe price ID, annual |
| `VITE_ENABLE_LOCAL_AUTH` | `true` allows device-only accounts in a production build; never ship it enabled |

Server-only (do not prefix with `VITE_`, do not put in the client bundle):

| Name | Purpose |
| --- | --- |
| `VEHICLE_PHOTO_ENHANCE_URL` | Optional background-removal provider for `enhance-vehicle-photo` |
| `VEHICLE_PHOTO_ENHANCE_KEY` | Provider key |

Supabase Edge Function secrets (not in this repo): a Stripe secret key and webhook signing secret for `stripe-checkout` / the webhook that writes `subscription_tier`.

Notable behavior: without Supabase, `vite dev` uses local accounts. A production build without Supabase fails closed. Without Firebase, in-app/device alerts still work; no cross-platform background push.

---

## 12. UI and design requirements

### Tokens

- Canvas `#050507`; cockpit canvas `#08090C`; surface/card `#0F1116`; hairline `rgba(255,255,255,0.06)`.
- Text: porcelain `#ECEEF2`, secondary `#949BA8`, muted `#7C8494`, micro `#68707E`, faint `#4B5361`.
- Telemetry: cyan `#38BDF8`, emerald `#10B981`, amber `#F59E0B`, crimson `#EF4444`.
- Type: Proxima Nova for both UI and figures (CDN link in `index.html`); display leading `1.04`, tracking `-0.03em`; numbers use `.font-num` with tabular/lining figures so digits never shift; units use `.num-unit` at 0.7em in `#7C8494`.
- Body copy 13 to 16 px, `#949BA8`, line-height 1.65, max 54ch. Micro labels 10.5 px, uppercase, tracking 0.12em.
- Cards: `rounded-2xl`, `#0F1116`, 1 px hairline. Buttons are pill-shaped; primary is porcelain on obsidian, secondary glass, premium uses a cyan tint.
- `.metal-text` is the signature gradient for the second half of display headlines.
- Layout: cockpit max width 5xl with 5/8 padding and a floating bottom nav; landing max width 6xl.
- Motion must respect `prefers-reduced-motion` (global CSS collapses durations; ambient videos turn off).
- Mobile minimum input font is 16 px to prevent iOS zoom; safe-area padding on the top bar and bottom nav.
- Accessibility: focus-visible rings, `aria-current` on nav, dialog roles via the shared `Dialog`, labels on icon-only buttons, `translate="no"` on brand/vehicle/unit strings so machine translation does not mangle them.

### Motion specification

| Surface | Values |
| --- | --- |
| Launch intro | 0.65 s iris `circle(140% at 50% 46%)` to `circle(0% …)` with `cubic-bezier(.22,1,.36,1)`; opacity, 1.04 scale, 7 px blur; progress bar 2.6 s; hard close at 7 s (1.2 s if video fails); body scroll locked |
| Hero parallax | scale 1 to 1.14, video y 0 to 90, content y 0 to -70, content opacity 1 to 0 at 85%, vignette opacity 0.12 to 0.82 and scale 1 to 1.22 |
| Pinned showroom | section 400vh, sticky 100dvh, spring stiffness 90 / damping 28; car scale 0.94 to 1.04 to 0.98, rotateX 10 to -5 deg, y 30 to -20; chapters start at 0.03 + i*0.235, each 0.235 long, fade/slide/scale 0.97 to 1 |
| Garage reveal (scroll) | scroll offset `start 82%` to `center 46%`, spring stiffness 36 / damping 17 / mass 0.95; clip finishes at 84% of travel; photo gates 82% to 98% of real video position; seek lerp 0.34, epsilon 0.015; door grade `brightness(.68) contrast(1.12) saturate(.75)`; photo mask radial ellipse 96x92%, four-edge feather |
| Garage reveal (cockpit) | one-shot playback at 1.25x, replay resets clip and progress |
| Seamless video loop | desktop two layers crossfading 1100 ms, standby starts 1.2 s before the end, rate 0.85 (0.8 ambient); touch/small screens use one layer with a 0.9 obsidian veil at the seam; only visible clips play (IntersectionObserver, 160 px margin) |
| Bottom nav | active pill `layoutId`, spring 420 / 34 |
| Numeric readouts | 0.24 s opacity fade only; no count-up |
| Health ring | stroke-dashoffset over 1.4 s, `cubic-bezier(.22,1,.36,1)` |
| Card entrances | 0.5 to 0.6 s, y 12 to 24 px, stagger 0.06 to 0.12 s, `whileInView` once with -40 to -80 px margins |
| Hero card scroll tilt | scale 0.95 to 1 to 1.03, rotateX 4 to 0 to -3 deg, perspective 1000 |
| Reduced motion | no video playback, no ambient clips, CSS animations effectively disabled |

### Animation do-nots

- No bounce, no springy overshoot on money or safety information.
- No fake numbers animating before data exists; `AnimatedNumber` renders the final value immediately.
- Do not add a second decoder per visible clip on touch devices.
- Do not remove `playsInline`, `muted` or the WebKit playsinline attributes; iOS will otherwise go fullscreen or refuse inline playback.

---

## 13. Running, verifying and deploying

```bash
npm install
cp .env.example .env.local     # optional for the demo
npm run dev                    # http://127.0.0.1:5173, host 127.0.0.1
npm run typecheck              # tsc --noEmit, strict, must be zero
npm run build                  # typecheck + vite build, output dist/
npm run preview                # serve the production build on 127.0.0.1
```

There are no tests, no lint script and no formatter. If you add them, add scripts rather than replacing existing ones.

### Deploy (Vercel)

- Project `carvia`, team `cherejdi-baciu-javiers-projects`; framework preset Vite; build `npm run build`; output `dist`.
- `vercel.json` provides the SPA rewrite, HSTS, CSP (Supabase, Firebase, Overpass, Stripe), immutable asset caching, no-cache `sw.js`, and the manifest content type.
- Add every `VITE_*` variable per environment, then redeploy. env changes require a new build.
- Verification habit: confirm the promoted deployment, then compare a live asset hash with `dist/assets/` and check that a newly added string exists in the served bundle. Lazy chunks are not referenced in `index.html`; take the hash from the local build.
- Supabase Auth URL configuration: Site URL plus `<origin>/app` redirects for production and localhost.

### Security checklist for changes

- Do not add a client write path to `subscription_tier`, `stripe_customer_id` or promo code rows.
- Keep Storage writes inside `<user_id>/<vehicle_id>/`; keep `photo_url` pointed at the bucket.
- Keep all private queries RLS-scoped; never accept a user id from a client payload as authority.
- Run the migration/SQL editor step for any schema change, and keep scripts idempotent (`if not exists`, `drop policy if exists`).
- Do not print secrets, tokens, service keys or PATs in chat or commits.

---

## 14. Current status

Implemented, committed and deployed (latest first):

- `94fb94a` make purchase price explicit, never invent a value (migration 008, `—` guards, 20-locale helper copy and Set purchase price)
- `f31068e` read LPG prices from the renamed ministry field
- `2769cd9` price-aware refuel flow, nearby stations, push setup
- `1cd1462` ask for purchase price when a vehicle is added
- `09866c3` Infricar rebrand and multilingual cockpit
- `f264c4d` lifetime access codes, PWA icon polish
- `6583c28` real baselines for new vehicles
- earlier: initial CarVia PWA

Database state at handoff: one live vehicle (Audi, `purchase_price` 4500, purchase mileage 133,216, current 145,216, value ~2,484); zero rows at `purchase_price = 2000` or `0`. Migration 008 applied. Migrations 001 to 008 and `SETUP_ALL.sql` are in the repo.

Last verified: `npx tsc --noEmit` exit 0; `npm run build` exit 0 with 68 precache entries; pushed and promoted on Vercel; the live entry bundle contained the new purchase-price strings. The UI was **not** clicked through in a browser.

---

## 15. Pending work, gaps and known issues

### Known bugs

1. **Insurance drawer shows €0 cover for unpriced cars.** `InsuranceDrawer.tsx` builds the premium from `activeVehicle.current_estimated_value`, which is 0 when no purchase price is set, and the description prints that value as "insured value". Guard it with `hasPurchasePrice` and show `—` or hide the quote, consistent with the rest of the app.
2. **Migration ordering.** `security_hardening.sql` references `vehicle_model_cache`, which `005` drops. Apply it before `005`, or use `SETUP_ALL.sql`.
3. **Promo redemption with the incremental path.** `002`'s `profiles_guard_subscription_tier` does not accept the RPC's `carvia.billing_write` flag. `SETUP_ALL.sql` drops that trigger; otherwise redemption can fail with a permission error.
4. **RTL is partial.** Arabic sets `dir=rtl`, but several components use physical `left`/`right` utilities, so spacing and mirroring are not complete.

### Unfinished features

- **Stripe Edge Functions are absent** (`supabase/functions/` is empty). `stripe-checkout` must accept `{ priceId, interval, successUrl, cancelUrl }` with a bearer token and return `{ url }` or `{ checkoutUrl }`; a webhook must write the tier as `service_role`. Until then the UI reports setup instead of charging.
- **AI photo enhancement** is only a client seam (`enhance-vehicle-photo`); no provider is connected and no function exists.
- **Receipt/document "scan"** is a file upload, not OCR. There is no OCR dependency; a `vendor-ocr` chunk rule exists in `vite.config.ts` but nothing imports it.
- **Tuning is catalog-only.** `mesh_3d_identifier` is stored but no visual fitment is rendered.
- **Garage stage copy** ("The garage is yours", upload prompt, replay) is English-only, so the 20-locale claim does not cover the hero stage.
- **Translation coverage.** Still English: landing page and all marketing prose, legal pages, validation errors in dialogs and `store.tsx`, `VehicleSettingsDialog`, `InsuranceDrawer`, Overview card labels, Maintenance and Fuel & Trips body copy, `dueLabel()` output, toasts, and the Resale Passport (its HTML is English, with a CarVia masthead).
- **No automated tests, lint or formatting.** All verification is manual.
- **`Dict.purchase.addPrice` is unused.** It was kept to avoid touching 20 files; either use it or remove it in a dedicated copy pass.
- **Legal identity placeholders.** `src/lib/legal.ts` contains operator name, tax id, address, phone, registry and DPO placeholders that must be completed before a commercial launch.
- **README is stale.** It still says five migrations and describes some behaviors that have since changed; treat this file as the current reference.
- **Resale Passport branding** still prints `CARVIA` in the masthead.
- **Guest/demo state is ephemeral.** Demo edits do not persist beyond the visit except the photo (IndexedDB) and tier choice.

### Good next steps, in rough priority

1. Fix the insurance value guard.
2. Finish translations for the dialogs and cockpit labels that users see daily.
3. Implement the Stripe function and webhook, then test a real checkout and a service-role tier write.
4. Harden the migration story: fold `security_hardening` into the numbered sequence or make its legacy table statement conditional.
5. Add a minimal test setup (Vitest) around `depreciation`, `maintenance`, `fuel`, `fuelStations` parsing, CSV escaping and entitlement gates, since these are pure and high-risk.
6. Complete RTL using logical properties (`ms-`/`me-`, `start`/`end`).

---

## 16. Working agreements for Claude Code

- Read the file you are about to change and its callers first. The store is the only mutation path for garage data; do not write Supabase rows directly from a component.
- Prefer editing existing files. Do not add dependencies for what Tailwind, Framer Motion or `Intl` already do.
- Preserve the `carvia.*` and `infricar.*` storage keys and the service worker scopes.
- Any new user-facing string should go through `Dict` if it is on a translated surface; if you add a key, add it to all 20 locales and `types.ts`. Never ship a partially typed dictionary.
- Keep money, value, depreciation and true cost honest: no fallback numbers, `—` when the input is missing, and a direct path to set the purchase price.
- When changing schema, add a new idempotent migration (next number) and mirror it in `SETUP_ALL.sql`; do not edit applied migrations unless the change is a documented fix.
- When changing motion, match the existing easing vocabulary (`cubic-bezier(.22,1,.36,1)`), keep durations between 0.2 and 0.6 s for UI, and respect reduced motion.
- Verify with `npm run typecheck` and `npm run build`. If you touch Supabase behavior, also describe the SQL step and what was or was not exercised against a real project.
- Do not claim a visual result you did not see, or a database behavior you did not run. State limitations plainly.
