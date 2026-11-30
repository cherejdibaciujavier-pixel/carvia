import type { Dict } from '../types';

export const ar: Dict = {
  name: 'العربية',
  tagline: 'السيارة، بلا تعقيد',
  nav: {
    overview: 'نظرة عامة',
    maintenance: 'الصيانة',
    fuel: 'الوقود والرحلات',
    garage: 'المرآب',
    account: 'الحساب',
  },
  actions: {
    logFuel: 'إضافة تعبئة وقود',
    logService: 'إضافة صيانة',
    addVehicle: 'إضافة مركبة',
    save: 'حفظ',
    cancel: 'إلغاء',
    signOut: 'تسجيل الخروج',
    goPro: 'الترقية إلى Pro',
    redeem: 'تفعيل',
    startFree: 'ابدأ مجانًا',
  },
  plan: {
    free: 'حساب مجاني',
    pro: 'عضو Pro',
    lifetimeActive: 'تم تفعيل Pro مدى الحياة',
    accessCode: 'رمز الوصول',
    accessCodeHint: 'يُتحقق منه على خوادمنا. يفتح الرمز ميزات Pro مدى الحياة لهذا الحساب.',
    checking: 'جارٍ التحقق…',
  },
  upgrade: {
    annual: 'سنوي',
    monthly: 'شهري',
    perMonth: 'شهريًا',
    perYear: 'سنويًا',
  },
  service: {
    oil: 'زيت وفلاتر المحرك',
    filters: 'فلتر الهواء والمقصورة',
    brakes: 'فحمات وسائل الفرامل',
    timing: 'حزام / سلسلة التوقيت',
    inspection: 'الفحص الفني الدوري',
  },
  units: {
    km: 'كم',
    fuelEconomy: 'لتر/100 كم',
  },
  language: {
    label: 'اللغة',
    search: 'ابحث عن لغة',
    noResults: 'لا توجد لغة مطابقة',
  },
  vehicles: {
    zero: 'مركبة',
    one: 'مركبة',
    two: 'مركبتان',
    few: 'مركبات',
    many: 'مركبة',
    other: 'مركبة',
  },
};
