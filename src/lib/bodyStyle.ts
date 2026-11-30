import type { BodyStyle } from './types';

const STYLE_RULES: { style: BodyStyle; patterns: RegExp }[] = [
  {
    style: 'convertible',
    patterns: /cabrio|cabriolet|convertible|roadster|spider|spyder|targa|drophead|mx-5|miata/i,
  },
  {
    style: 'pickup',
    patterns: /pickup|pick-up|double cab|crew cab|hilux|ranger|navara|amarok|f-150|gladiator|tundra|tacoma/i,
  },
  {
    style: 'wagon',
    patterns: /wagon|estate|avant|combi|touring|sportbrake|shooting brake|variant|allroad|outback|clubsport|sw\b/i,
  },
  {
    style: 'suv',
    patterns: /suv|crossover|4x4|off-?road|qashqai|tucson|sportage|rav4|cx-5|macan|stelvio|xc60|xc40|xc90|gle|glc|glb|q7|q5|q3|x3|x5|t-roc|t-cross|kodiaq|tarraco|ateca|duster|captur|3008|puma|ev6|juke/i,
  },
  {
    style: 'coupe',
    patterns: /coup[eé]|fastback|gran ?turismo|\bgt\b|supra|mustang|911|giulia|cla\b/i,
  },
  {
    style: 'hatchback',
    patterns: /hatch|golf|ibiza|clio|208|308|civic|focus|i20|i30|ceed|polo|mini|sandero|mazda3|corolla|born|leaf|giulietta/i,
  },
  {
    style: 'sedan',
    patterns: /sedan|saloon|limousine|accord|passat|octavia|model 3|taycan|giulia/i,
  },
];

/** Best-effort body-style detection for arbitrary custom make/model text. */
export function inferBodyStyle(text: string): BodyStyle {
  const value = text.trim();
  if (!value) return 'sedan';
  for (const rule of STYLE_RULES) {
    if (rule.patterns.test(value)) return rule.style;
  }
  return 'sedan';
}

export const BODY_STYLE_LABEL: Record<BodyStyle, string> = {
  sedan: 'Sedan',
  hatchback: 'Hatchback',
  coupe: 'Coupé',
  suv: 'SUV',
  wagon: 'Wagon / Estate',
  convertible: 'Convertible',
  pickup: 'Pickup',
};
