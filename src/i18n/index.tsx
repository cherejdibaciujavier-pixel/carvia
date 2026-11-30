import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DICTS } from './locales';
import { selectPlural, setActiveLocale } from './format';
import {
  LOCALES,
  RTL_LOCALES,
  type Dict,
  type LanguageOption,
  type Locale,
} from './types';

const STORAGE_KEY = 'infricar.locale.v1';

const isLocale = (value: string | null | undefined): value is Locale =>
  Boolean(value) && (LOCALES as readonly string[]).includes(value as string);

/** pt-BR → pt, zh-Hans-CN → zh. */
function baseTag(tag: string | undefined): Locale | null {
  if (!tag) return null;
  const base = tag.toLowerCase().split('-')[0];
  return isLocale(base) ? base : null;
}

function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (isLocale(stored)) return stored;
  const candidates = [...(navigator.languages ?? []), navigator.language];
  for (const candidate of candidates) {
    const match = baseTag(candidate);
    if (match) return match;
  }
  return 'en';
}

const SERVICE_KEYS: Record<string, keyof Dict['service']> = {
  'Engine Oil & Filter': 'oil',
  'Air & Cabin Filters': 'filters',
  'Brake Pads & Fluid': 'brakes',
  'Timing Belt / Chain': 'timing',
  'Periodic Technical Inspection (ITP/ITV)': 'inspection',
};

interface I18nContextValue {
  locale: Locale;
  t: Dict;
  dir: 'ltr' | 'rtl';
  setLocale: (locale: Locale) => void;
  languages: LanguageOption[];
  vehicleCount: (count: number) => string;
  serviceLabel: (type: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const LANGUAGES: LanguageOption[] = LOCALES.map((code) => ({
  code,
  name: DICTS[code].name,
  dir: RTL_LOCALES.includes(code) ? 'rtl' : 'ltr',
}));

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  useEffect(() => {
    setActiveLocale(locale);
    const dir = RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      /* private mode: the choice still applies for this session */
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    const t = DICTS[locale];
    return {
      locale,
      t,
      dir: RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr',
      setLocale,
      languages: LANGUAGES,
      vehicleCount: (count: number) =>
        `${new Intl.NumberFormat(locale).format(count)} ${selectPlural(t.vehicles, count)}`,
      serviceLabel: (type: string) => {
        const key = SERVICE_KEYS[type];
        return key ? t.service[key] : type;
      },
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>');
  return context;
}

export type { Dict, Locale } from './types';
export { LOCALES } from './types';
