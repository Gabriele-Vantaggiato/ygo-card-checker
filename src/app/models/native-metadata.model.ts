import type { PublicEffectComparison } from './public-effect-evidence.model';
export type MetadataNumbers = readonly [
  alias: number,
  region: number | null,
  type: number,
  race: number,
  attribute: number,
  level: number,
  attack: number,
  defense: number | null,
  left: number | null,
  right: number | null,
  link: number | null,
  setcodes: readonly number[],
  category: number | null,
];
export type MetadataEntry = readonly [
  sources: number,
  preferred: number,
  numbers: MetadataNumbers | null,
  labelMasks: readonly number[],
  conflict: number,
  evidence: readonly number[] | null,
];
export interface NativeMetadataIndex {
  version: 1;
  sources: string[];
  coverage: Record<string, number>;
  dictionary: string[];
  entries: Record<string, MetadataEntry>;
  publicComparison?: PublicEffectComparison;
  cycleFacts?: Record<string, readonly [number, number]>;
}
export interface LocalEffectLabels {
  id: number;
  language: 'it' | 'en';
  source: 'MDPro4' | 'YGORD' | 'YGORD All-in-One';
  strings: string[];
  fallback: boolean;
}
export const TYPE_FLAGS = [
  [0x1, 'Monster', 'Mostro'],
  [0x2, 'Spell', 'Magia'],
  [0x4, 'Trap', 'Trappola'],
  [0x10, 'Normal', 'Normale'],
  [0x20, 'Effect', 'Effetto'],
  [0x40, 'Fusion', 'Fusione'],
  [0x80, 'Ritual', 'Rituale'],
  [0x100, 'Trap Monster', 'Mostro Trappola'],
  [0x200, 'Spirit', 'Spirit'],
  [0x400, 'Union', 'Unione'],
  [0x800, 'Gemini', 'Gemello'],
  [0x1000, 'Tuner', 'Tuner'],
  [0x2000, 'Synchro', 'Synchro'],
  [0x4000, 'Token', 'Segna-Mostro'],
  [0x10000, 'Quick-Play', 'Rapida'],
  [0x20000, 'Continuous', 'Continua'],
  [0x40000, 'Equip', 'Equipaggiamento'],
  [0x80000, 'Field', 'Terreno'],
  [0x100000, 'Counter', 'Contro-Trappola'],
  [0x200000, 'Flip', 'Scoperta'],
  [0x400000, 'Toon', 'Toon'],
  [0x800000, 'Xyz', 'Xyz'],
  [0x1000000, 'Pendulum', 'Pendulum'],
  [0x2000000, 'Special Summon', 'Evocazione Speciale'],
  [0x4000000, 'Link', 'Link'],
] as const;
export const CATEGORY_LABELS = [
  ['Spell/Trap removal', 'Distruzione M/T'],
  ['Monster destruction', 'Distruzione mostri'],
  ['Banish', 'Bandire'],
  ['Graveyard', 'Cimitero'],
  ['Return to hand', 'Ritorno in mano'],
  ['Return to Deck', 'Ritorno nel Deck'],
  ['Hand destruction', 'Distruzione mano'],
  ['Deck destruction', 'Distruzione Deck'],
  ['Draw', 'Pescata'],
  ['Search', 'Ricerca'],
  ['Recovery', 'Recupero'],
  ['Position', 'Posizione'],
  ['Control', 'Controllo'],
  ['ATK/DEF change', 'Modifica ATK/DEF'],
  ['Piercing', 'Perforante'],
  ['Repeat attack', 'Attacchi multipli'],
  ['Limit attack', 'Limite attacco'],
  ['Direct attack', 'Attacco diretto'],
  ['Special Summon', 'Evocazione Speciale'],
  ['Token', 'Segna-Mostro'],
  ['Type-related', 'Relativo al Tipo'],
  ['Attribute-related', 'Relativo ad Attributo'],
  ['LP damage', 'Danno LP'],
  ['LP recovery', 'Recupero LP'],
  ['Destroy', 'Distruzione'],
  ['Select', 'Selezione'],
  ['Counter', 'Segnalini'],
  ['Gamble', 'Sorte'],
  ['Fusion-related', 'Relativo a Fusione'],
  ['Tuner-related', 'Relativo a Tuner'],
  ['Xyz-related', 'Relativo a Xyz'],
  ['Negate effect', 'Negazione effetto'],
] as const; // MDPro deck editor: strings.conf system 1100..1131, not Lua CATEGORY_* constants.
const RACES = [
  'Warrior',
  'Spellcaster',
  'Fairy',
  'Fiend',
  'Zombie',
  'Machine',
  'Aqua',
  'Pyro',
  'Rock',
  'Winged Beast',
  'Plant',
  'Insect',
  'Thunder',
  'Dragon',
  'Beast',
  'Beast-Warrior',
  'Dinosaur',
  'Fish',
  'Sea Serpent',
  'Reptile',
  'Psychic',
  'Divine-Beast',
  'Creator God',
  'Wyrm',
  'Cyberse',
  'Illusion',
];
const ATTRS = ['EARTH', 'WATER', 'FIRE', 'WIND', 'LIGHT', 'DARK', 'DIVINE'];
export function hasBit(mask: number | null | undefined, bit: number): boolean {
  return mask != null && Math.floor(mask / bit) % 2 === 1;
}
export function nativeCategoryLabels(mask: number | null | undefined, english: boolean): string[] {
  return CATEGORY_LABELS.flatMap((labels, i) =>
    hasBit(mask, 2 ** i) ? [labels[english ? 0 : 1]] : [],
  );
}
export function nativeTypeLabels(type: number, english: boolean): string[] {
  return TYPE_FLAGS.flatMap(([flag, en, it]) => (hasBit(type, flag) ? [english ? en : it] : []));
}
export function raceLabels(mask: number): string[] {
  return RACES.filter((_, i) => hasBit(mask, 2 ** i));
}
export function attributeLabels(mask: number): string[] {
  return ATTRS.filter((_, i) => hasBit(mask, 2 ** i));
}
export const ARROWS = [
  [0x001, '↙'],
  [0x002, '↓'],
  [0x004, '↘'],
  [0x008, '←'],
  [0x020, '→'],
  [0x040, '↖'],
  [0x080, '↑'],
  [0x100, '↗'],
] as const;
export function linkArrows(mask: number): string {
  return ARROWS.filter(([bit]) => hasBit(mask, bit))
    .map(([, arrow]) => arrow)
    .join(' ');
}
export function labelSlots(mask: number): number[] {
  return Array.from({ length: 16 }, (_, i) => i + 1).filter((i) => hasBit(mask, 2 ** (i - 1)));
}
export function nativeFilterOptions(english: boolean) {
  return [
    ...CATEGORY_LABELS.map(([en, it], i) => ({
      value: `mdpro:category:${i}`,
      label: 'MDPro · ' + (english ? en : it),
    })),
    ...TYPE_FLAGS.map(([bit, en, it]) => ({
      value: `mdpro:type:${bit}`,
      label: 'MDPro · ' + (english ? en : it),
    })),
  ];
}
export function matchesNativeFilter(entry: MetadataEntry | undefined, value: string): boolean {
  const m = value.match(/^mdpro:(category|type):(\d+)$/),
    n = entry?.[2];
  if (!m || !n) return false;
  const bit = Number(m[2]);
  return m[1] === 'category'
    ? bit >= 0 && bit < 32 && hasBit(n[12], 2 ** bit)
    : TYPE_FLAGS.some(([flag]) => flag === bit) && hasBit(n[2], bit);
}
export function isLocalEffectLabels(x: unknown, id: number): x is LocalEffectLabels {
  const v = x as LocalEffectLabels;
  return (
    !!v &&
    v.id === id &&
    ['it', 'en'].includes(v.language) &&
    ['MDPro4', 'YGORD', 'YGORD All-in-One'].includes(v.source) &&
    typeof v.fallback === 'boolean' &&
    Array.isArray(v.strings) &&
    v.strings.length === 16 &&
    v.strings.every((s) => typeof s === 'string' && s.length <= 2048)
  );
}
