import type { Dict } from '../types';

export const cs: Dict = {
  name: 'Čeština',
  tagline: 'Vlastnictví bez starostí',
  nav: {
    overview: 'Přehled',
    maintenance: 'Servis',
    fuel: 'Palivo a jízdy',
    garage: 'Garáž',
    account: 'Účet',
  },
  actions: {
    logFuel: 'Přidat tankování',
    logService: 'Přidat servis',
    addVehicle: 'Přidat vozidlo',
    save: 'Uložit',
    cancel: 'Zrušit',
    signOut: 'Odhlásit se',
    goPro: 'Přejít na Pro',
    redeem: 'Aktivovat',
    startFree: 'Začít zdarma',
  },
  plan: {
    free: 'Účet zdarma',
    pro: 'Člen Pro',
    lifetimeActive: 'Doživotní Pro aktivní',
    accessCode: 'Přístupový kód',
    accessCodeHint:
      'Ověřováno na našich serverech. Kód odemkne doživotní Pro pro tento účet.',
    checking: 'Ověřuji…',
  },
  upgrade: {
    annual: 'Ročně',
    monthly: 'Měsíčně',
    perMonth: 'měsíčně',
    perYear: 'ročně',
  },
  service: {
    oil: 'Motorový olej a filtr',
    filters: 'Vzduchový a kabinový filtr',
    brakes: 'Brzdové destičky a kapalina',
    timing: 'Rozvodový řemen / řetěz',
    inspection: 'STK',
  },
  units: {
    km: 'km',
    fuelEconomy: 'l/100 km',
  },
  language: {
    label: 'Jazyk',
    search: 'Hledat jazyky',
    noResults: 'Žádný jazyk neodpovídá',
  },
  purchase: {
    price: "Kupní cena",
    hint: "Slouží k odhadu aktuální tržní hodnoty a znehodnocení.",
    mileage: "Stav tachometru při koupi",
    mileageHint: "Nech prázdné, pokud jsi auto koupil s aktuálním stavem.",
    currentMileage: "Aktuální stav tachometru (km)",
    addPrice: "Přidat kupní cenu",
  },
  vehicles: { one: 'vozidlo', few: 'vozidla', many: 'vozidel', other: 'vozidla' },
};
