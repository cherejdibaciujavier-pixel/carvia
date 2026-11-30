import type { Dict } from '../types';

export const ko: Dict = {
  name: '한국어',
  tagline: '차 소유를 차분하게',
  nav: {
    overview: '개요',
    maintenance: '정비',
    fuel: '주유 및 주행',
    garage: '차고',
    account: '계정',
  },
  actions: {
    logFuel: '주유 기록',
    logService: '정비 기록',
    addVehicle: '차량 추가',
    save: '저장',
    cancel: '취소',
    signOut: '로그아웃',
    goPro: 'Pro로 업그레이드',
    redeem: '등록',
    startFree: '무료로 시작',
  },
  plan: {
    free: '무료 계정',
    pro: 'Pro 멤버',
    lifetimeActive: '평생 Pro 활성화됨',
    accessCode: '액세스 코드',
    accessCodeHint: '당사 서버에서 검증합니다. 코드를 입력하면 이 계정에 평생 Pro가 열립니다.',
    checking: '확인 중…',
  },
  upgrade: {
    annual: '연간',
    monthly: '월간',
    perMonth: '월 기준',
    perYear: '연 기준',
  },
  service: {
    oil: '엔진 오일 및 필터',
    filters: '에어 및 실내 필터',
    brakes: '브레이크 패드 및 오일',
    timing: '타이밍 벨트 / 체인',
    inspection: '정기 검사',
  },
  units: {
    km: 'km',
    fuelEconomy: 'L/100km',
  },
  language: {
    label: '언어',
    search: '언어 검색',
    noResults: '일치하는 언어가 없습니다',
  },
  purchase: {
    price: "구매 가격",
    hint: "현재 시장 가치와 감가상각을 추정하는 데 사용됩니다.",
    mileage: "구매 시 주행거리",
    mileageHint: "현재 주행거리로 구매했다면 비워 두세요.",
    currentMileage: "현재 주행거리(km)",
    addPrice: "구매 가격 추가",
  },
  vehicles: { other: '대' },
};
