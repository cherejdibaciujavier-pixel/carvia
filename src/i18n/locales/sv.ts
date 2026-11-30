import type { Dict } from '../types';

export const sv: Dict = {
  name: 'Svenska',
  tagline: 'Ägandet, i lugn och ro',
  nav: {
    overview: 'Översikt',
    maintenance: 'Service',
    fuel: 'Bränsle och resor',
    garage: 'Garage',
    account: 'Konto',
  },
  actions: {
    logFuel: 'Logga tankning',
    logService: 'Logga service',
    addVehicle: 'Lägg till fordon',
    save: 'Spara',
    cancel: 'Avbryt',
    signOut: 'Logga ut',
    goPro: 'Bli Pro',
    redeem: 'Aktivera',
    startFree: 'Börja gratis',
  },
  plan: {
    free: 'Gratis konto',
    pro: 'Pro-medlem',
    lifetimeActive: 'Livstids-Pro aktivt',
    accessCode: 'Åtkomstkod',
    accessCodeHint: 'Verifieras på våra servrar. Koden låser upp livstids-Pro för kontot.',
    checking: 'Kontrollerar…',
  },
  upgrade: {
    annual: 'Årligen',
    monthly: 'Månadsvis',
    perMonth: 'per månad',
    perYear: 'per år',
  },
  service: {
    oil: 'Motorolja och filter',
    filters: 'Luft- och kupéfilter',
    brakes: 'Bromsbelägg och bromsvätska',
    timing: 'Kamrem / kamkedja',
    inspection: 'Besiktning',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Språk',
    search: 'Sök språk',
    noResults: 'Inget språk matchar',
  },
  purchase: {
    price: "Inköpspris",
    hint: "Används för att uppskatta aktuellt marknadsvärde och värdeminskning.",
    mileage: "Mätarställning vid köp",
    mileageHint: "Lämna tomt om du köpte bilen med nuvarande mätarställning.",
    currentMileage: "Aktuell mätarställning (km)",
    addPrice: "Lägg till inköpspris",
  },
  vehicles: { one: 'fordon', other: 'fordon' },
};
