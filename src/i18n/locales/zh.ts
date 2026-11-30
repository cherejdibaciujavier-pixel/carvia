import type { Dict } from '../types';

export const zh: Dict = {
  name: '中文',
  tagline: '从容养车',
  nav: {
    overview: '概览',
    maintenance: '保养',
    fuel: '燃油与行程',
    garage: '车库',
    account: '账户',
  },
  actions: {
    logFuel: '记录加油',
    logService: '记录保养',
    addVehicle: '添加车辆',
    save: '保存',
    cancel: '取消',
    signOut: '退出登录',
    goPro: '升级 Pro',
    redeem: '兑换',
    startFree: '免费开始',
  },
  plan: {
    free: '免费账户',
    pro: 'Pro 会员',
    lifetimeActive: '终身 Pro 已启用',
    accessCode: '访问码',
    accessCodeHint: '由我们的服务器验证。该代码可为这个账户解锁终身 Pro。',
    checking: '正在验证…',
  },
  upgrade: {
    annual: '按年',
    monthly: '按月',
    perMonth: '每月',
    perYear: '每年',
  },
  service: {
    oil: '机油与机滤',
    filters: '空气滤芯与空调滤芯',
    brakes: '刹车片与制动液',
    timing: '正时皮带 / 链条',
    inspection: '年检',
  },
  units: {
    km: '公里',
    fuelEconomy: '升/100 公里',
  },
  language: {
    label: '语言',
    search: '搜索语言',
    noResults: '没有匹配的语言',
  },
  purchase: {
    price: "购买价格",
    hint: "用于估算当前市值和折旧。",
    mileage: "购买时里程",
    mileageHint: "若按当前里程购入可留空。",
    currentMileage: "当前里程（公里）",
    addPrice: "添加购买价格",
  },
  vehicles: { other: '辆车' },
};
