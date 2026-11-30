import type { SubscriptionTier } from './types';

/** Hard limits of the free tier. Everything else is unlimited or included. */
export const FREE_LIMITS = {
  maxVehicles: 1,
  maxCloudFiles: 3,
} as const;

/** Public Pro pricing, in euro. Annual is €39 billed once a year. */
export const PRO_PRICING = {
  monthly: 4.99,
  annual: 39,
  annualMonthly: 3.25,
  savePercent: 35,
} as const;

export interface Entitlements {
  plan: 'free' | 'pro';
  isPro: boolean;
  maxVehicles: number;
  maxCloudFiles: number;
  canUseUnlimitedVault: boolean;
  canExportResalePdf: boolean;
  canUseBuyerPrivacy: boolean;
  canViewDepreciationAnalytics: boolean;
  canExportCsv: boolean;
}

/**
 * Single source of truth for what a tier can do. The UI must read these flags
 * instead of comparing tier strings, so the demo preview can flip freely.
 */
export function entitlementsFor(tier: SubscriptionTier): Entitlements {
  const isPro = tier === 'premium';
  return {
    plan: isPro ? 'pro' : 'free',
    isPro,
    maxVehicles: isPro ? Number.POSITIVE_INFINITY : FREE_LIMITS.maxVehicles,
    maxCloudFiles: isPro ? Number.POSITIVE_INFINITY : FREE_LIMITS.maxCloudFiles,
    canUseUnlimitedVault: isPro,
    canExportResalePdf: isPro,
    canUseBuyerPrivacy: isPro,
    canViewDepreciationAnalytics: isPro,
    canExportCsv: isPro,
  };
}
