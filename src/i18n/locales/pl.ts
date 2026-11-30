import type { Dict } from '../types';

export const pl: Dict = {
  name: 'Polski',
  tagline: 'Własność bez stresu',
  nav: {
    overview: 'Przegląd',
    maintenance: 'Serwis',
    fuel: 'Paliwo i trasy',
    garage: 'Garaż',
    account: 'Konto',
  },
  actions: {
    logFuel: 'Dodaj tankowanie',
    logService: 'Dodaj serwis',
    addVehicle: 'Dodaj pojazd',
    save: 'Zapisz',
    cancel: 'Anuluj',
    signOut: 'Wyloguj',
    goPro: 'Przejdź na Pro',
    redeem: 'Aktywuj',
    startFree: 'Zacznij bezpłatnie',
  },
  plan: {
    free: 'Konto bezpłatne',
    pro: 'Członek Pro',
    lifetimeActive: 'Dożywotni Pro aktywny',
    accessCode: 'Kod dostępu',
    accessCodeHint:
      'Weryfikowane na naszych serwerach. Kod odblokowuje dożywotni Pro na tym koncie.',
    checking: 'Sprawdzanie…',
  },
  upgrade: {
    annual: 'Rocznie',
    monthly: 'Miesięcznie',
    perMonth: 'miesięcznie',
    perYear: 'rocznie',
  },
  service: {
    oil: 'Olej i filtr silnika',
    filters: 'Filtry powietrza i kabiny',
    brakes: 'Klocki i płyn hamulcowy',
    timing: 'Pasek / łańcuch rozrządu',
    inspection: 'Badanie techniczne',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Język',
    search: 'Szukaj języków',
    noResults: 'Brak pasującego języka',
  },
  purchase: {
    price: "Cena zakupu",
    hint: "Służy do szacowania aktualnej wartości rynkowej i amortyzacji.",
    mileage: "Przebieg przy zakupie",
    mileageHint: "Zostaw puste, jeśli kupiłeś auto przy obecnym przebiegu.",
    currentMileage: "Aktualny przebieg (km)",
    addPrice: "Dodaj cenę zakupu",
  },
  vehicles: { one: 'pojazd', few: 'pojazdy', many: 'pojazdów', other: 'pojazdu' },
};
