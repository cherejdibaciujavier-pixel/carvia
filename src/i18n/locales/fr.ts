import type { Dict } from '../types';

export const fr: Dict = {
  name: 'Français',
  tagline: 'La possession, en toute sérénité',
  nav: {
    overview: "Vue d'ensemble",
    maintenance: 'Entretien',
    fuel: 'Carburant et trajets',
    garage: 'Garage',
    account: 'Compte',
  },
  actions: {
    logFuel: 'Ajouter un plein',
    logService: 'Ajouter un entretien',
    addVehicle: 'Ajouter un véhicule',
    save: 'Enregistrer',
    cancel: 'Annuler',
    signOut: 'Se déconnecter',
    goPro: 'Passer à Pro',
    redeem: 'Activer',
    startFree: 'Commencer gratuitement',
  },
  plan: {
    free: 'Compte gratuit',
    pro: 'Membre Pro',
    lifetimeActive: 'Pro à vie actif',
    accessCode: "Code d'accès",
    accessCodeHint:
      'Vérifié sur nos serveurs. Le code débloque Pro à vie sur ce compte.',
    checking: 'Vérification…',
  },
  upgrade: {
    annual: 'Annuel',
    monthly: 'Mensuel',
    perMonth: 'par mois',
    perYear: 'par an',
  },
  service: {
    oil: 'Huile et filtre moteur',
    filters: 'Filtres à air et habitacle',
    brakes: 'Plaquettes et liquide de frein',
    timing: 'Courroie / chaîne de distribution',
    inspection: 'Contrôle technique',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Langue',
    search: 'Rechercher une langue',
    noResults: 'Aucune langue trouvée',
  },
  purchase: {
    price: "Prix d'achat",
    hint: "Sert à estimer la valeur de marché actuelle et la dépréciation.",
    mileage: "Kilométrage à l'achat",
    mileageHint: "Laisse vide si tu l'as achetée avec le kilométrage actuel.",
    currentMileage: "Kilométrage actuel (km)",
    addPrice: "Ajouter le prix d'achat",
  },
  vehicles: { one: 'véhicule', other: 'véhicules' },
};
