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

/**
 * Where the locale puts the currency symbol, so an input can show "€ |" or "| €".
 * A single sample number is enough: placement does not change with the value.
 */
export function currencyAffix() {
  const parts = new Intl.NumberFormat(activeLocale, {
    style: 'currency',
    currency: 'EUR',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  }).formatToParts(14500);
  const symbol = parts.find((part) => part.type === 'currency')?.value ?? '€';
  const symbolIndex = parts.findIndex((part) => part.type === 'currency');
  const integerIndex = parts.findIndex((part) => part.type === 'integer');
  return { symbol, before: symbolIndex >= 0 && integerIndex >= 0 && symbolIndex < integerIndex };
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

export function formatPricePerLiter(value: number) {
  return new Intl.NumberFormat(activeLocale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(safe(value));
}

/** Metres below a kilometre, one decimal above: "800 m" / "1,2 km". */
export function formatStationDistance(km: number) {
  const distance = Number.isFinite(km) ? Math.max(0, km) : 0;
  if (distance < 1) {
    return `${new Intl.NumberFormat(activeLocale, { maximumFractionDigits: 0 }).format(
      Math.round(distance * 1000),
    )} m`;
  }
  return `${new Intl.NumberFormat(activeLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(distance)} km`;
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
