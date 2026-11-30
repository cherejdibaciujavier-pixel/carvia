import type { Dict } from '../types';

export const ro: Dict = {
  name: 'Română',
  tagline: 'Proprietatea, pe înțeles',
  nav: {
    overview: 'Prezentare generală',
    maintenance: 'Întreținere',
    fuel: 'Combustibil și călătorii',
    garage: 'Garaj',
    account: 'Cont',
  },
  actions: {
    logFuel: 'Adaugă alimentare',
    logService: 'Adaugă service',
    addVehicle: 'Adaugă vehicul',
    save: 'Salvează',
    cancel: 'Anulează',
    signOut: 'Deconectare',
    goPro: 'Treci la Pro',
    redeem: 'Activează',
    startFree: 'Începe gratuit',
  },
  plan: {
    free: 'Cont gratuit',
    pro: 'Membru Pro',
    lifetimeActive: 'Pro pe viață activ',
    accessCode: 'Cod de acces',
    accessCodeHint:
      'Verificat pe serverele noastre. Codul deblochează Pro pe viață pentru acest cont.',
    checking: 'Se verifică…',
  },
  upgrade: {
    annual: 'Anual',
    monthly: 'Lunar',
    perMonth: 'pe lună',
    perYear: 'pe an',
  },
  service: {
    oil: 'Ulei și filtru motor',
    filters: 'Filtre de aer și habitaclu',
    brakes: 'Plăcuțe și lichid de frână',
    timing: 'Curea / lanț de distribuție',
    inspection: 'ITP',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Limbă',
    search: 'Caută limbi',
    noResults: 'Nicio limbă găsită',
  },
  purchase: {
    price: "Preț de achiziție",
    hint: "Folosit pentru estimarea valorii de piață și a deprecierii.",
    mileage: "Kilometraj la achiziție",
    mileageHint: "Completează doar dacă ai cumpărat mașina la un kilometraj mai mic.",
    currentMileage: "Kilometraj actual (km)",
    addPrice: "Adaugă prețul de achiziție",
  },
  vehicles: { one: 'vehicul', other: 'vehicule' },
};
