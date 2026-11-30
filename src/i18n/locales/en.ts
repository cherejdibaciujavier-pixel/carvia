import type { Dict } from '../types';

export const en: Dict = {
  name: 'English',
  tagline: 'Ownership, made calm',
  nav: {
    overview: 'Overview',
    maintenance: 'Maintenance',
    fuel: 'Fuel & Trips',
    garage: 'Garage',
    account: 'Account',
  },
  actions: {
    logFuel: 'Log fuel',
    logService: 'Log service',
    addVehicle: 'Add vehicle',
    save: 'Save',
    cancel: 'Cancel',
    signOut: 'Sign out',
    goPro: 'Go Pro',
    redeem: 'Redeem',
    startFree: 'Start free',
  },
  plan: {
    free: 'Free account',
    pro: 'Pro member',
    lifetimeActive: 'Lifetime Pro active',
    accessCode: 'Access code',
    accessCodeHint: 'Checked on our servers. A code unlocks Pro for life on this account.',
    checking: 'Checking…',
  },
  upgrade: {
    annual: 'Annual',
    monthly: 'Monthly',
    perMonth: 'per month',
    perYear: 'per year',
  },
  service: {
    oil: 'Engine oil & filter',
    filters: 'Air & cabin filters',
    brakes: 'Brake pads & fluid',
    timing: 'Timing belt / chain',
    inspection: 'MOT',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Language',
    search: 'Search languages',
    noResults: 'No languages match',
  },
  purchase: {
    price: "Purchase price",
    hint: "Used to estimate current market value and depreciation.",
    mileage: "Odometer at purchase",
    mileageHint: "Defaults to the current odometer, so nothing is driven since purchase.",
    currentMileage: "Current mileage (km)",
    addPrice: "Add purchase price",
  },
  vehicles: { one: 'vehicle', other: 'vehicles' },
};
