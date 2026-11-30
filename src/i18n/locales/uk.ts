import type { Dict } from '../types';

export const uk: Dict = {
  name: 'Українська',
  tagline: 'Володіння без зайвих турбот',
  nav: {
    overview: 'Огляд',
    maintenance: 'Обслуговування',
    fuel: 'Паливо та поїздки',
    garage: 'Гараж',
    account: 'Акаунт',
  },
  actions: {
    logFuel: 'Додати заправку',
    logService: 'Додати обслуговування',
    addVehicle: 'Додати авто',
    save: 'Зберегти',
    cancel: 'Скасувати',
    signOut: 'Вийти',
    goPro: 'Перейти на Pro',
    redeem: 'Активувати',
    startFree: 'Почати безкоштовно',
  },
  plan: {
    free: 'Безкоштовний акаунт',
    pro: 'Учасник Pro',
    lifetimeActive: 'Довічний Pro активний',
    accessCode: 'Код доступу',
    accessCodeHint:
      'Перевіряється на наших серверах. Код відкриває довічний Pro для цього акаунта.',
    checking: 'Перевірка…',
  },
  upgrade: {
    annual: 'Щорічно',
    monthly: 'Щомісяця',
    perMonth: 'на місяць',
    perYear: 'на рік',
  },
  service: {
    oil: 'Мастило та фільтр двигуна',
    filters: 'Повітряний і салонний фільтри',
    brakes: 'Гальмівні колодки та рідина',
    timing: 'Ремінь / ланцюг ГРМ',
    inspection: 'Техогляд',
  },
  units: {
    km: 'км',
    fuelEconomy: 'л/100 км',
  },
  language: {
    label: 'Мова',
    search: 'Пошук мов',
    noResults: 'Мову не знайдено',
  },
  purchase: {
    price: "Ціна придбання",
    hint: "Використовується для оцінки поточної ринкової вартості та амортизації.",
    mileage: "Пробіг на момент придбання",
    mileageHint: "Залиш порожнім, якщо купував авто з поточним пробігом.",
    currentMileage: "Поточний пробіг (км)",
    addPrice: "Додати ціну придбання",
  },
  vehicles: { one: 'авто', few: 'авто', many: 'авто', other: 'авто' },
};
