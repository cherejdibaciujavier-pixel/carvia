import type { Locale, PluralCategory } from './types';

/**
 * A module-level active locale lets the existing format helpers in lib/utils
 * stay synchronous while still following the user's language.
 */
let activeLocale: Locale = 'en';

export const setActiveLocale = (locale: Locale) => {
  activeLocale = locale;
};

export const getActiveLocale = (): Locale => activeLocale;

const safe = (value: number) => (Number.isFinite(value) ? value : 0);

export function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat(activeLocale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(safe(value));
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat(activeLocale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(Math.round(safe(value)));
}

export function formatCurrencyCents(value: number) {
  return new Intl.NumberFormat(activeLocale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe(value));
}

export function formatDistance(km: number) {
  const distance = new Intl.NumberFormat(activeLocale, { maximumFractionDigits: 0 }).format(
    Math.max(0, Math.round(safe(km))),
  );
  return `${distance} km`;
}

/** Unit badge only, without a value: "L/100 km" reads the same in every locale. */
export const fuelEconomyUnit = 'L/100 km';

export function formatFuelEconomy(value: number) {
  return `${new Intl.NumberFormat(activeLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(safe(value))} L/100 km`;
}

export function formatDateValue(value: string | Date | null | undefined) {
  if (!value) return 'N/A';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'N/A';
  return new Intl.DateTimeFormat(activeLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatShortDateValue(value: string | Date | null | undefined) {
  if (!value) return 'N/A';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'N/A';
  return new Intl.DateTimeFormat(activeLocale, { day: '2-digit', month: 'short' }).format(date);
}

export function formatDateTimeValue(value: string | Date | null | undefined) {
  if (!value) return 'N/A';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'N/A';
  return new Intl.DateTimeFormat(activeLocale, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatMonthLabel(date: Date) {
  return new Intl.DateTimeFormat(activeLocale, { month: 'short', year: '2-digit' }).format(date);
}

export function pluralCategory(count: number): PluralCategory {
  return new Intl.PluralRules(activeLocale).select(count) as PluralCategory;
}

/** Correct plural form with a graceful fallback for categories a locale omits. */
export function selectPlural(forms: Partial<Record<PluralCategory, string>>, count: number) {
  return forms[pluralCategory(count)] ?? forms.other ?? forms.one ?? '';
}
