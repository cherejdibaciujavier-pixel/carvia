import type { Dict, Locale } from '../types';
import { en } from './en';
import { ro } from './ro';
import { es } from './es';
import { de } from './de';
import { fr } from './fr';
import { it } from './it';
import { pt } from './pt';
import { nl } from './nl';
import { pl } from './pl';
import { uk } from './uk';
import { ru } from './ru';
import { tr } from './tr';
import { ar } from './ar';
import { zh } from './zh';
import { ja } from './ja';
import { ko } from './ko';
import { sv } from './sv';
import { el } from './el';
import { cs } from './cs';
import { hu } from './hu';

export const DICTS: Record<Locale, Dict> = {
  en,
  ro,
  es,
  de,
  fr,
  it,
  pt,
  nl,
  pl,
  uk,
  ru,
  tr,
  ar,
  zh,
  ja,
  ko,
  sv,
  el,
  cs,
  hu,
};
