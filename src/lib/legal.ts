/**
 * Single source of truth for legal identity, processors and browser storage.
 * Values marked as placeholders must be completed by the operator before a
 * commercial launch. Keeping them here avoids drift between legal pages.
 */

export const LEGAL_UPDATED = '27 November 2026';

export const OPERATOR = {
  legalName: 'Infricar Operator, S.L.',
  tradeName: 'Infricar',
  taxId: 'NIF / CIF / VAT number',
  address: 'Registered street address, city, postal code, Spain',
  email: 'legal@infricar.app',
  privacyEmail: 'privacy@infricar.app',
  phone: '+34 000 000 000',
  registry: 'Commercial registry, volume, folio and sheet',
  dpo: 'Data protection contact',
} as const;

export interface Provider {
  name: string;
  purpose: string;
  location: string;
}

/** Infrastructure disclosed on the Legal Notice page. */
export const HOSTING_PROVIDERS: Provider[] = [
  {
    name: 'Vercel Inc.',
    purpose: 'Application hosting, static asset delivery and edge network',
    location: 'United States, with EU edge locations',
  },
  {
    name: 'Supabase Inc.',
    purpose: 'Authentication, Postgres database and object storage',
    location: 'European Union region, Frankfurt',
  },
  {
    name: 'Stripe Payments Europe, Ltd.',
    purpose: 'Card payments, invoices, receipts and the customer portal',
    location: 'Ireland',
  },
];

/** Processors named in the Privacy Policy, including optional features. */
export const PROCESSORS: Provider[] = [
  ...HOSTING_PROVIDERS,
  {
    name: 'Google Ireland Limited, Firebase Cloud Messaging',
    purpose: 'Push notification delivery, only when device alerts are enabled',
    location: 'European Union and United States',
  },
  {
    name: 'OpenStreetMap Foundation, Overpass API',
    purpose: 'Fuel station lookup from an approximate coordinate, only when detection is enabled',
    location: 'European Union',
  },
];

export interface StorageItem {
  name: string;
  type: string;
  purpose: string;
  duration: string;
  category: 'Strictly necessary' | 'Optional';
}

/** Every cookie, localStorage key and IndexedDB store the app can write. */
export const STORAGE_ITEMS: StorageItem[] = [
  {
    name: 'sb-<project-ref>-auth-token',
    type: 'Cookie and local storage',
    purpose: 'Supabase Auth session, so you stay signed in and requests are authorised',
    duration: 'Until sign out or token expiry',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia.consent.v1',
    type: 'Local storage',
    purpose: 'Remembers your cookie choice on this device',
    duration: 'Until cleared, or 180 days for the companion cookie',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia_consent',
    type: 'Cookie',
    purpose: 'Mirrors your cookie choice for server-side and edge checks',
    duration: '180 days',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia.garage.v1.<user-id>',
    type: 'Local storage',
    purpose: 'Local cache of your vehicles and logs so the cockpit opens instantly',
    duration: 'Until sign out or browser data is cleared',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia.gps.enabled',
    type: 'Local storage',
    purpose: 'Remembers whether opt-in trip and station detection is on',
    duration: 'Until you change it or clear browser data',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia.demo.tier.v1',
    type: 'Local storage',
    purpose: 'Remembers the Free or Pro preview tier inside the public demo',
    duration: 'Until cleared',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia.cloud-documents.v1',
    type: 'Local storage',
    purpose: 'Demo vault metadata. No file body is stored by this build.',
    duration: 'Until you remove the file or clear browser data',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia.withdrawals.v1',
    type: 'Local storage',
    purpose: 'Keeps a copy of your withdrawal receipt on this device',
    duration: 'Until cleared',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia.local-accounts.v1 / carvia.local-session.v1',
    type: 'Local storage',
    purpose: 'Device-only accounts used when Supabase is not configured in development',
    duration: 'Until cleared',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia-photos',
    type: 'IndexedDB',
    purpose: 'Demo vehicle photos, kept on this device only',
    duration: 'Until you replace the photo or clear browser data',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia-cinema and Workbox caches',
    type: 'Service worker cache',
    purpose: 'Offline shell and locally cached studio video loops',
    duration: 'Until the cache is replaced or cleared',
    category: 'Strictly necessary',
  },
  {
    name: 'carvia_affiliate',
    type: 'Cookie',
    purpose: '30-day attribution for a tuning part or insurance offer you clicked',
    duration: '30 days, and only after marketing consent',
    category: 'Optional',
  },
];
