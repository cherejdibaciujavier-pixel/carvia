import type { Dict } from '../types';

export const de: Dict = {
  name: 'Deutsch',
  tagline: 'Besitz, ganz ruhig',
  nav: {
    overview: 'Übersicht',
    maintenance: 'Wartung',
    fuel: 'Kraftstoff & Fahrten',
    garage: 'Garage',
    account: 'Konto',
  },
  actions: {
    logFuel: 'Tanken erfassen',
    logService: 'Service erfassen',
    addVehicle: 'Fahrzeug hinzufügen',
    save: 'Speichern',
    cancel: 'Abbrechen',
    signOut: 'Abmelden',
    goPro: 'Pro holen',
    redeem: 'Einlösen',
    startFree: 'Kostenlos starten',
  },
  plan: {
    free: 'Kostenloses Konto',
    pro: 'Pro-Mitglied',
    lifetimeActive: 'Lifetime-Pro aktiv',
    accessCode: 'Zugangscode',
    accessCodeHint:
      'Wird auf unseren Servern geprüft. Der Code schaltet Pro dauerhaft für dieses Konto frei.',
    checking: 'Wird geprüft…',
  },
  upgrade: {
    annual: 'Jährlich',
    monthly: 'Monatlich',
    perMonth: 'pro Monat',
    perYear: 'pro Jahr',
  },
  service: {
    oil: 'Motoröl & Filter',
    filters: 'Luft- und Innenraumfilter',
    brakes: 'Bremsbeläge & -flüssigkeit',
    timing: 'Zahnriemen / Steuerkette',
    inspection: 'HU / TÜV',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Sprache',
    search: 'Sprachen durchsuchen',
    noResults: 'Keine Sprache gefunden',
  },
  purchase: {
    price: "Kaufpreis",
    hint: "Dient zur Schätzung von aktuellem Marktwert und Wertverlust.",
    mileage: "Kilometerstand beim Kauf",
    mileageHint: "Leer lassen, wenn du das Auto mit dem aktuellen Kilometerstand gekauft hast.",
    currentMileage: "Aktueller Kilometerstand (km)",
    addPrice: "Kaufpreis hinzufügen",
  },
  vehicles: { one: 'Fahrzeug', other: 'Fahrzeuge' },
};
