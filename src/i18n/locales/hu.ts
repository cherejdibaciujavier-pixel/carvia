import type { Dict } from '../types';

export const hu: Dict = {
  name: 'Magyar',
  tagline: 'Tulajdonlás nyugodtan',
  nav: {
    overview: 'Áttekintés',
    maintenance: 'Szerviz',
    fuel: 'Üzemanyag és utak',
    garage: 'Garázs',
    account: 'Fiók',
  },
  actions: {
    logFuel: 'Tankolás rögzítése',
    logService: 'Szerviz rögzítése',
    addVehicle: 'Jármű hozzáadása',
    save: 'Mentés',
    cancel: 'Mégse',
    signOut: 'Kijelentkezés',
    goPro: 'Pro előfizetés',
    redeem: 'Beváltás',
    startFree: 'Ingyenes kezdés',
  },
  plan: {
    free: 'Ingyenes fiók',
    pro: 'Pro tag',
    lifetimeActive: 'Élettartam Pro aktív',
    accessCode: 'Hozzáférési kód',
    accessCodeHint:
      'Szervereinken ellenőrizzük. A kód élettartamra szóló Pro-t nyit ezen a fiókon.',
    checking: 'Ellenőrzés…',
  },
  upgrade: {
    annual: 'Éves',
    monthly: 'Havi',
    perMonth: 'havonta',
    perYear: 'évente',
  },
  service: {
    oil: 'Motorolaj és szűrő',
    filters: 'Levegő- és pollenszűrő',
    brakes: 'Fékbetét és fékfolyadék',
    timing: 'Vezérműszíj / lánc',
    inspection: 'Műszaki vizsga',
  },
  units: {
    km: 'km',
    fuelEconomy: 'l/100 km',
  },
  language: {
    label: 'Nyelv',
    search: 'Nyelvek keresése',
    noResults: 'Nincs találat',
  },
  purchase: {
    price: "Vételár",
    hint: "Az aktuális piaci érték és az értékcsökkenés becsléséhez.",
    mileage: "Kilométeróra állása vásárláskor",
    mileageHint: "Hagyd üresen, ha a jelenlegi kilométerállással vásároltad.",
    currentMileage: "Jelenlegi kilométeróra állás (km)",
    addPrice: "Vételár hozzáadása",
  },
  vehicles: { one: 'jármű', other: 'jármű' },
};
