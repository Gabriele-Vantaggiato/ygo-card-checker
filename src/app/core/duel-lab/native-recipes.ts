import type { LabCard } from './deck.models';
import { nativeRecipeIndex } from './native-recipe-index.generated';

export type MaterialFilter = {
  key: 'any' | 'code' | 'attribute' | 'race' | 'set';
  value?: number | string;
};
export type NativeRecipe =
  | { kind: 'fusion'; slots: MaterialFilter[] }
  | { kind: 'synchro'; tuner: MaterialFilter; nonTuner: MaterialFilter; min: number; max: number };
const raceNames: Record<string, string> = {
  BEASTWARRIOR: 'Beast-Warrior',
  WINDBEAST: 'Winged Beast',
  WINGEDBEAST: 'Winged Beast',
  PSYCHO: 'Psychic',
  SEASERPENT: 'Sea Serpent',
  DIVINE: 'Divine-Beast',
};
const title = (s: string) => s[0] + s.slice(1).toLowerCase();
function filter(name: string, value: string): MaterialFilter | null {
  const key = name.replace(/^Is(?:Fusion)?/, '');
  if (key === 'Code' || key === 'SetCard') {
    if (!/^(?:\d+|0x[0-9a-f]+)$/i.test(value)) return null;
    return { key: key === 'Code' ? 'code' : 'set', value: Number(value) };
  }
  if (key === 'Race' && /^RACE_[A-Z]+$/.test(value)) {
    const r = value.slice(5);
    return { key: 'race', value: raceNames[r] ?? title(r) };
  }
  if (key === 'Attribute' && /^ATTRIBUTE_(EARTH|WATER|FIRE|WIND|LIGHT|DARK|DIVINE)$/.test(value))
    return { key: 'attribute', value: value.slice(10) };
  return null;
}
function oneFilter(expr: string, clean: string): MaterialFilter | null {
  if (expr === 'nil') return { key: 'any' };
  const call = expr.match(/^aux\.FilterBoolFunction\(Card\.(Is\w+),([^,()]+)\)$/);
  if (call) return filter(call[1], call[2]);
  if (!/^[a-zA-Z0-9_.]+$/.test(expr)) return null;
  // Recognize only trivial full function bodies: no arbitrary Lua is evaluated.
  const name = expr.replace(/\./g, '\\.');
  const fn = clean.match(
    new RegExp(
      'function\\s+' +
        name +
        '\\s*\\(\\s*(\\w+)\\s*\\)\\s*return\\s+\\1:(Is\\w+)\\(\\s*([^,()\\s]+)\\s*\\)\\s*end\\b',
    ),
  );
  return fn ? filter(fn[2], fn[3]) : null;
}
function argsAt(s: string, start: number): string[] | null {
  let depth = 0,
    part = '',
    out: string[] = [];
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (c === '(') depth++;
    if (c === ')') {
      if (depth === 0) {
        out.push(part.replace(/\s+/g, ''));
        return out;
      }
      depth--;
    }
    if (c === ',' && depth === 0) {
      out.push(part.replace(/\s+/g, ''));
      part = '';
    } else part += c;
  }
  return null;
}
export function extractNativeRecipe(source: string): NativeRecipe | null {
  const clean = source.replace(/--\[\[[\s\S]*?\]\]/g, '').replace(/--[^\r\n]*/g, '');
  const matches = [...clean.matchAll(/\baux\.(AddSynchroProcedure\w*|AddFusionProc\w*)\s*\(/g)];
  // Multiple registrations or unsupported variants cannot be summarized as exact single recipes.
  if (matches.length !== 1) return null;
  const m = matches[0],
    a = argsAt(clean, m.index! + m[0].length);
  if (!a || a[0] !== 'c') return null;
  if (m[1] === 'AddSynchroProcedure' && (a.length === 4 || a.length === 5)) {
    const tuner = oneFilter(a[1], clean),
      non = a[2].match(/^aux\.NonTuner\((.*)\)$/);
    // NonTuner may have a direct Card.Is... predicate and value.
    if (!non) return null;
    const direct = non[1].match(/^Card\.(Is\w+),([^,()]+)$/);
    const nonTuner = direct ? filter(direct[1], direct[2]) : oneFilter(non[1], clean);
    if (!/^\d+$/.test(a[3]) || (a.length === 5 && !/^\d+$/.test(a[4]))) return null;
    const min = Number(a[3]),
      max = a.length === 5 ? Number(a[4]) : 4;
    return tuner && nonTuner && min >= 1 && max >= min && max <= 4
      ? { kind: 'synchro', tuner, nonTuner, min, max }
      : null;
  }
  const codeCount = m[1].match(/^AddFusionProcCode([234])$/)?.[1];
  if (
    codeCount &&
    a.length === Number(codeCount) + 3 &&
    a.slice(-2).every((x) => /^(true|false)$/.test(x)) &&
    a.slice(1, -2).every((x) => /^\d+$/.test(x))
  )
    return {
      kind: 'fusion',
      slots: a.slice(1, -2).map((x) => ({ key: 'code', value: Number(x) })),
    };
  if (
    m[1] === 'AddFusionProcCodeRep' &&
    a.length === 5 &&
    /^\d+$/.test(a[1]) &&
    /^[2-5]$/.test(a[2]) &&
    a.slice(-2).every((x) => /^(true|false)$/.test(x))
  )
    return {
      kind: 'fusion',
      slots: Array.from({ length: Number(a[2]) }, () => ({ key: 'code', value: Number(a[1]) })),
    };
  if (m[1] === 'AddFusionProcFun2' && a.length === 4 && /^(true|false)$/.test(a[3])) {
    const slots = a.slice(1, 3).map((x) => oneFilter(x, clean));
    if (slots.every((x) => x && x.key !== 'any'))
      return { kind: 'fusion', slots: slots as MaterialFilter[] };
  }
  return null;
}
export function nativeRecipe(card: LabCard | undefined): NativeRecipe | null {
  return card ? (nativeRecipeIndex[card.id] ?? null) : null;
}
export function materialMatches(card: LabCard, slot: MaterialFilter): boolean {
  switch (slot.key) {
    case 'any':
      return true;
    case 'code':
      return card.id === slot.value;
    case 'race':
      return card.race === slot.value;
    case 'attribute':
      return card.attribute === slot.value;
    case 'set': {
      const v = Number(slot.value);
      return !!card.setcodes?.some(
        (s) => (s & 0xfff) === (v & 0xfff) && (s & v & 0xf000) === (v & 0xf000),
      );
    }
  }
}
/** Physical indices are consumed; even identical names need separate copies. No substitute/name changing effects inferred. */
export function matchFusion(
  slots: readonly MaterialFilter[],
  pool: readonly LabCard[],
): number[] | null {
  const chosen: number[] = [];
  function search(i: number): boolean {
    if (i === slots.length) return true;
    for (let j = 0; j < pool.length; j++)
      if (
        !chosen.includes(j) &&
        /Monster/i.test(pool[j].type) &&
        materialMatches(pool[j], slots[i])
      ) {
        chosen.push(j);
        if (search(i + 1)) return true;
        chosen.pop();
      }
    return false;
  }
  return search(0) ? chosen : null;
}
/** Standard Synchro uses exactly one Tuner and actual printed levels of distinct field copies. */
export function matchSynchro(
  recipe: Extract<NativeRecipe, { kind: 'synchro' }>,
  level: number,
  field: readonly LabCard[],
): number[] | null {
  const monster = (c: LabCard) => /Monster/i.test(c.type) && !/XYZ|Link/i.test(c.type) && !!c.level;
  for (let t = 0; t < field.length; t++) {
    const tuner = field[t];
    if (!monster(tuner) || !/Tuner/i.test(tuner.type) || !materialMatches(tuner, recipe.tuner))
      continue;
    const chosen = [t];
    function search(j: number, sum: number): boolean {
      const n = chosen.length - 1;
      if (sum === level && n >= recipe.min && n <= recipe.max) return true;
      if (sum >= level || n >= recipe.max) return false;
      for (let i = j; i < field.length; i++)
        if (
          i !== t &&
          monster(field[i]) &&
          !/Tuner/i.test(field[i].type) &&
          materialMatches(field[i], recipe.nonTuner)
        ) {
          chosen.push(i);
          if (search(i + 1, sum + field[i].level!)) return true;
          chosen.pop();
        }
      return false;
    }
    if (search(0, tuner.level!)) return chosen;
  }
  return null;
}
export function nativeRecipeLabel(
  card: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
  english = false,
): string | null {
  const req = nativeRecipe(card);
  if (!req) return null;
  const label = (s: MaterialFilter) =>
    s.key === 'code'
      ? (catalog.get(Number(s.value))?.name ?? String(s.value))
      : s.key === 'set'
        ? s.value === 0x8
          ? 'HERO'
          : s.value === 0x3008
            ? 'Elemental HERO'
            : `Set 0x${Number(s.value).toString(16)}`
        : s.key === 'any'
          ? ''
          : String(s.value);
  return req.kind === 'fusion'
    ? `${req.slots.map(label).join(' + ')} · ${english ? 'distinct printed materials; verify the summon method' : 'materiali stampati distinti; verifica il metodo di evocazione'}`
    : `1 Tuner ${label(req.tuner)} + ${req.min}${req.min === req.max ? '' : '–' + req.max} non-Tuner ${label(req.nonTuner)} · ${english ? 'sum' : 'somma'} Lv${card?.level}`;
}
