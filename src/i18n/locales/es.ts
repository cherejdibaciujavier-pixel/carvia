import type { Dict } from '../types';

export const es: Dict = {
  name: 'Español',
  tagline: 'La propiedad, en calma',
  nav: {
    overview: 'Resumen',
    maintenance: 'Mantenimiento',
    fuel: 'Combustible y viajes',
    garage: 'Garaje',
    account: 'Cuenta',
  },
  actions: {
    logFuel: 'Registrar repostaje',
    logService: 'Registrar revisión',
    addVehicle: 'Añadir vehículo',
    save: 'Guardar',
    cancel: 'Cancelar',
    signOut: 'Cerrar sesión',
    goPro: 'Hazte Pro',
    redeem: 'Canjear',
    startFree: 'Empezar gratis',
  },
  plan: {
    free: 'Cuenta gratuita',
    pro: 'Miembro Pro',
    lifetimeActive: 'Pro de por vida activo',
    accessCode: 'Código de acceso',
    accessCodeHint:
      'Se verifica en nuestros servidores. El código desbloquea Pro de por vida en esta cuenta.',
    checking: 'Comprobando…',
  },
  upgrade: {
    annual: 'Anual',
    monthly: 'Mensual',
    perMonth: 'al mes',
    perYear: 'al año',
  },
  service: {
    oil: 'Aceite y filtro del motor',
    filters: 'Filtros de aire y habitáculo',
    brakes: 'Pastillas y líquido de frenos',
    timing: 'Correa / cadena de distribución',
    inspection: 'ITV',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Idioma',
    search: 'Buscar idiomas',
    noResults: 'Ningún idioma coincide',
  },
  purchase: {
    price: "Precio de compra",
    hint: "Se usa para estimar el valor de mercado y la depreciación.",
    mileage: "Kilometraje en la compra",
    mileageHint: "Déjalo vacío si lo compraste con el kilometraje actual.",
    currentMileage: "Kilometraje actual (km)",
    addPrice: "Añadir precio de compra",
  },
  vehicles: { one: 'vehículo', other: 'vehículos' },
};
