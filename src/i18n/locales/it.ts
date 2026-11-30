import type { Dict } from '../types';

export const it: Dict = {
  name: 'Italiano',
  tagline: "Il possesso, con calma",
  nav: {
    overview: 'Panoramica',
    maintenance: 'Manutenzione',
    fuel: 'Carburante e viaggi',
    garage: 'Garage',
    account: 'Account',
  },
  actions: {
    logFuel: 'Registra rifornimento',
    logService: 'Registra tagliando',
    addVehicle: 'Aggiungi veicolo',
    save: 'Salva',
    cancel: 'Annulla',
    signOut: 'Esci',
    goPro: 'Passa a Pro',
    redeem: 'Attiva',
    startFree: 'Inizia gratis',
  },
  plan: {
    free: 'Account gratuito',
    pro: 'Membro Pro',
    lifetimeActive: 'Pro a vita attivo',
    accessCode: 'Codice di accesso',
    accessCodeHint:
      'Verificato sui nostri server. Il codice sblocca Pro a vita su questo account.',
    checking: 'Verifica…',
  },
  upgrade: {
    annual: 'Annuale',
    monthly: 'Mensile',
    perMonth: 'al mese',
    perYear: "all'anno",
  },
  service: {
    oil: 'Olio e filtro motore',
    filters: 'Filtri aria e abitacolo',
    brakes: 'Pastiglie e liquido freni',
    timing: 'Cinghia / catena di distribuzione',
    inspection: 'Revisione',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Lingua',
    search: 'Cerca lingue',
    noResults: 'Nessuna lingua trovata',
  },
  vehicles: { one: 'veicolo', other: 'veicoli' },
};
