import type { Dict } from '../types';

export const ru: Dict = {
  name: 'Русский',
  tagline: 'Владение без лишних забот',
  nav: {
    overview: 'Обзор',
    maintenance: 'Обслуживание',
    fuel: 'Топливо и поездки',
    garage: 'Гараж',
    account: 'Аккаунт',
  },
  actions: {
    logFuel: 'Добавить заправку',
    logService: 'Добавить обслуживание',
    addVehicle: 'Добавить автомобиль',
    save: 'Сохранить',
    cancel: 'Отмена',
    signOut: 'Выйти',
    goPro: 'Перейти на Pro',
    redeem: 'Активировать',
    startFree: 'Начать бесплатно',
  },
  plan: {
    free: 'Бесплатный аккаунт',
    pro: 'Участник Pro',
    lifetimeActive: 'Пожизненный Pro активен',
    accessCode: 'Код доступа',
    accessCodeHint:
      'Проверяется на наших серверах. Код открывает пожизненный Pro для этого аккаунта.',
    checking: 'Проверка…',
  },
  upgrade: {
    annual: 'Ежегодно',
    monthly: 'Ежемесячно',
    perMonth: 'в месяц',
    perYear: 'в год',
  },
  service: {
    oil: 'Масло и фильтр двигателя',
    filters: 'Воздушный и салонный фильтры',
    brakes: 'Колодки и тормозная жидкость',
    timing: 'Ремень / цепь ГРМ',
    inspection: 'Техосмотр',
  },
  units: {
    km: 'км',
    fuelEconomy: 'л/100 км',
  },
  language: {
    label: 'Язык',
    search: 'Поиск языков',
    noResults: 'Языки не найдены',
  },
  purchase: {
    price: "Цена покупки",
    hint: "Используется для оценки текущей рыночной стоимости и амортизации.",
    mileage: "Пробег при покупке",
    mileageHint: "Оставь пустым, если покупал машину с текущим пробегом.",
    currentMileage: "Текущий пробег (км)",
    addPrice: "Добавить цену покупки",
  },
  vehicles: { one: 'автомобиль', few: 'автомобиля', many: 'автомобилей', other: 'автомобиля' },
};
