import type { Dict } from '../types';

export const tr: Dict = {
  name: 'Türkçe',
  tagline: 'Sahiplenmek, sakinlikle',
  nav: {
    overview: 'Genel bakış',
    maintenance: 'Bakım',
    fuel: 'Yakıt ve yolculuklar',
    garage: 'Garaj',
    account: 'Hesap',
  },
  actions: {
    logFuel: 'Yakıt ekle',
    logService: 'Bakım ekle',
    addVehicle: 'Araç ekle',
    save: 'Kaydet',
    cancel: 'İptal',
    signOut: 'Çıkış yap',
    goPro: "Pro'ya geç",
    redeem: 'Etkinleştir',
    startFree: 'Ücretsiz başla',
  },
  plan: {
    free: 'Ücretsiz hesap',
    pro: 'Pro üye',
    lifetimeActive: 'Ömür boyu Pro etkin',
    accessCode: 'Erişim kodu',
    accessCodeHint:
      'Sunucularımızda doğrulanır. Kod, bu hesapta ömür boyu Pro açar.',
    checking: 'Kontrol ediliyor…',
  },
  upgrade: {
    annual: 'Yıllık',
    monthly: 'Aylık',
    perMonth: 'aylık',
    perYear: 'yıllık',
  },
  service: {
    oil: 'Motor yağı ve filtresi',
    filters: 'Hava ve polen filtresi',
    brakes: 'Fren balataları ve sıvısı',
    timing: 'Triger kayışı / zinciri',
    inspection: 'Muayene (TÜVTÜRK)',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Dil',
    search: 'Dil ara',
    noResults: 'Eşleşen dil yok',
  },
  purchase: {
    price: "Satın alma fiyatı",
    hint: "Güncel piyasa değerini ve değer kaybını tahmin etmek için kullanılır.",
    mileage: "Satın alma kilometresi",
    mileageHint: "Aracı güncel kilometreyle aldıysan boş bırak.",
    currentMileage: "Güncel kilometre (km)",
    addPrice: "Satın alma fiyatı ekle",
  },
  vehicles: { one: 'araç', other: 'araç' },
};
