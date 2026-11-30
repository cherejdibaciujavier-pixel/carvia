import type { Dict } from '../types';

export const pt: Dict = {
  name: 'Português',
  tagline: 'A posse, com calma',
  nav: {
    overview: 'Visão geral',
    maintenance: 'Manutenção',
    fuel: 'Combustível e viagens',
    garage: 'Garagem',
    account: 'Conta',
  },
  actions: {
    logFuel: 'Registar abastecimento',
    logService: 'Registar revisão',
    addVehicle: 'Adicionar veículo',
    save: 'Guardar',
    cancel: 'Cancelar',
    signOut: 'Terminar sessão',
    goPro: 'Passar a Pro',
    redeem: 'Ativar',
    startFree: 'Começar grátis',
  },
  plan: {
    free: 'Conta gratuita',
    pro: 'Membro Pro',
    lifetimeActive: 'Pro vitalício ativo',
    accessCode: 'Código de acesso',
    accessCodeHint:
      'Verificado nos nossos servidores. O código desbloqueia o Pro vitalício nesta conta.',
    checking: 'A verificar…',
  },
  upgrade: {
    annual: 'Anual',
    monthly: 'Mensal',
    perMonth: 'por mês',
    perYear: 'por ano',
  },
  service: {
    oil: 'Óleo e filtro do motor',
    filters: 'Filtros de ar e habitáculo',
    brakes: 'Pastilhas e líquido de travões',
    timing: 'Correia / corrente de distribuição',
    inspection: 'Inspeção (IPO)',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100 km',
  },
  language: {
    label: 'Idioma',
    search: 'Pesquisar idiomas',
    noResults: 'Nenhum idioma encontrado',
  },
  purchase: {
    price: "Preço de compra",
    hint: "Usado para estimar o valor de mercado atual e a depreciação.",
    mileage: "Quilometragem na compra",
    mileageHint: "Deixa vazio se compraste o carro com a quilometragem atual.",
    currentMileage: "Quilometragem atual (km)",
    addPrice: "Adicionar preço de compra",
  },
  vehicles: { one: 'veículo', other: 'veículos' },
};
