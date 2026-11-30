import type { Dict } from '../types';

export const ja: Dict = {
  name: '日本語',
  tagline: 'クルマの所有を、静かに',
  nav: {
    overview: '概要',
    maintenance: 'メンテナンス',
    fuel: '給油とドライブ',
    garage: 'ガレージ',
    account: 'アカウント',
  },
  actions: {
    logFuel: '給油を記録',
    logService: '整備を記録',
    addVehicle: '車両を追加',
    save: '保存',
    cancel: 'キャンセル',
    signOut: 'ログアウト',
    goPro: 'Pro にアップグレード',
    redeem: '有効化',
    startFree: '無料で始める',
  },
  plan: {
    free: '無料アカウント',
    pro: 'Pro メンバー',
    lifetimeActive: '生涯 Pro が有効',
    accessCode: 'アクセスコード',
    accessCodeHint: '当社のサーバーで検証します。コードを使うとこのアカウントで生涯 Pro が有効になります。',
    checking: '確認中…',
  },
  upgrade: {
    annual: '年払い',
    monthly: '月払い',
    perMonth: '月あたり',
    perYear: '年あたり',
  },
  service: {
    oil: 'エンジンオイルとフィルター',
    filters: 'エアフィルターとエアコンフィルター',
    brakes: 'ブレーキパッドとフルード',
    timing: 'タイミングベルト / チェーン',
    inspection: '車検',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100km',
  },
  language: {
    label: '言語',
    search: '言語を検索',
    noResults: '一致する言語がありません',
  },
  vehicles: { other: '台' },
};
