export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

export const LOCALES = [
  'en',
  'ro',
  'es',
  'de',
  'fr',
  'it',
  'pt',
  'nl',
  'pl',
  'uk',
  'ru',
  'tr',
  'ar',
  'zh',
  'ja',
  'ko',
  'sv',
  'el',
  'cs',
  'hu',
] as const;

export type Locale = (typeof LOCALES)[number];

export interface Dict {
  /** Native language name, shown in the picker. */
  name: string;
  tagline: string;
  nav: {
    overview: string;
    maintenance: string;
    fuel: string;
    garage: string;
    account: string;
  };
  actions: {
    logFuel: string;
    logService: string;
    addVehicle: string;
    save: string;
    cancel: string;
    signOut: string;
    goPro: string;
    redeem: string;
    startFree: string;
  };
  plan: {
    free: string;
    pro: string;
    lifetimeActive: string;
    accessCode: string;
    accessCodeHint: string;
    checking: string;
  };
  upgrade: {
    annual: string;
    monthly: string;
    perMonth: string;
    perYear: string;
  };
  service: {
    oil: string;
    filters: string;
    brakes: string;
    timing: string;
    inspection: string;
  };
  units: {
    km: string;
    fuelEconomy: string;
  };
  language: {
    label: string;
    search: string;
    noResults: string;
  };
  purchase: {
    price: string;
    hint: string;
    mileage: string;
    mileageHint: string;
    currentMileage: string;
    addPrice: string;
  };
  vehicles: Partial<Record<PluralCategory, string>>;
}

export interface LanguageOption {
  code: Locale;
  name: string;
  dir: 'ltr' | 'rtl';
}

export const RTL_LOCALES: Locale[] = ['ar'];
