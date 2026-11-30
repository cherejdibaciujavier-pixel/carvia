import type { CookiePreferences, TuningPart } from './types';
import { safeParseJson } from './utils';

const CONSENT_KEY = 'carvia.consent.v1';
const AFFILIATE_COOKIE = 'carvia_affiliate';
export const CONSENT_UPDATED_EVENT = 'carvia:consent-updated';
export const OPEN_COOKIE_PREFERENCES_EVENT = 'carvia:open-cookie-preferences';
const ATTRIBUTION_DAYS = 30;

export const DEFAULT_CONSENT: CookiePreferences = {
  necessary: true,
  analytics: false,
  marketing: false,
  updated_at: new Date(0).toISOString(),
};

export function readConsent(): CookiePreferences | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(CONSENT_KEY);
  if (!raw) return null;
  const parsed = safeParseJson<CookiePreferences | null>(raw, null);
  if (!parsed) return null;
  return { ...DEFAULT_CONSENT, ...parsed, necessary: true };
}

export function writeConsent(preferences: Omit<CookiePreferences, 'updated_at'>) {
  const value: CookiePreferences = {
    ...preferences,
    necessary: true,
    updated_at: new Date().toISOString(),
  };
  window.localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  document.cookie = `carvia_consent=${encodeURIComponent(
    JSON.stringify({ analytics: value.analytics, marketing: value.marketing }),
  )}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax${
    window.location.protocol === 'https:' ? '; Secure' : ''
  }`;
  return value;
}

/** Any footer or legal link can reopen the consent bar without a reload. */
export function openCookiePreferences() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(OPEN_COOKIE_PREFERENCES_EVENT));
}

export function consentAllows(category: 'analytics' | 'marketing') {
  const preferences = readConsent();
  return Boolean(preferences?.[category]);
}

export function setConsentCookie(name: string, value: string, days = 180) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${
    days * 86_400
  }; SameSite=Lax${window.location.protocol === 'https:' ? '; Secure' : ''}`;
}

/**
 * Affiliate attribution is only written when the visitor granted marketing
 * consent. Returns false when consent is missing so the CTA can stay untracked.
 */
export function recordAffiliateClick(part: TuningPart) {
  if (!consentAllows('marketing')) return false;
  const payload = JSON.stringify({
    part_id: part.id,
    supplier: part.supplier_name,
    category: part.category,
    clicked_at: new Date().toISOString(),
  });
  setConsentCookie(AFFILIATE_COOKIE, payload, ATTRIBUTION_DAYS);
  return true;
}

export function readAffiliateAttribution(): {
  part_id: string;
  supplier: string;
  category: string;
  clicked_at: string;
} | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${AFFILIATE_COOKIE}=`));
  if (!match) return null;
  const raw = decodeURIComponent(match.split('=').slice(1).join('='));
  return safeParseJson(raw, null);
}

export { AFFILIATE_COOKIE, CONSENT_KEY, ATTRIBUTION_DAYS };
