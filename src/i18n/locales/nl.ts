import type { Dict } from '../types';

export const nl: Dict = {
  name: 'Nederlands',
  tagline: 'Bezit, in alle rust',
  nav: {
    overview: 'Overzicht',
    maintenance: 'Onderhoud',
    fuel: 'Brandstof en ritten',
    garage: 'Garage',
    account: 'Account',
  },
  actions: {
    logFuel: 'Tankbeurt toevoegen',
    logService: 'Onderhoud toevoegen',
    addVehicle: 'Voertuig toevoegen',
    save: 'Opslaan',
    cancel: 'Annuleren',
    signOut: 'Afmelden',
    goPro: 'Ga Pro',
    redeem: 'Inwisselen',
    startFree: 'Gratis starten',
  },
  plan: {
    free: 'Gratis account',
    pro: 'Pro-lid',
    lifetimeActive: 'Levenslang Pro actief',
    accessCode: 'Toegangscode',
    accessCodeHint:
      'Gecontroleerd op onze servers. De code ontgrendelt levenslang Pro op dit account.',
    checking: 'Controleren…',
  },
  upgrade: {
    annual: 'Jaarlijks',
    monthly: 'Maandelijks',
    perMonth: 'per maand',
    perYear: 'per jaar',
  },
  service: {
    oil: 'Motorolie en filter',
    filters: 'Lucht- en interieurfilter',
    brakes: 'Remblokken en -vloeistof',
    timing: 'Distributieriem / -ketting',
    inspection: 'APK',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Taal',
    search: 'Zoek talen',
    noResults: 'Geen taal gevonden',
  },
  vehicles: { one: 'voertuig', other: 'voertuigen' },
};
