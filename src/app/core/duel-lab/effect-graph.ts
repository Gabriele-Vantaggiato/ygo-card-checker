import type { LabCard, LabDeck } from './deck-engine';
import { bag, deckErrors, sampleOpening } from './deck-engine';
import type { SemanticCardProfile } from '../../models/semantic-card.model';

/** Observations about registered callbacks, NOT a Lua interpreter or a ruling oracle. */
export interface LuaCallback {
  name: string;
  calls: string[];
  zones: string[];
  reasons: string[];
  filters: string[];
  discard: 'effect' | 'cost' | 'summon' | null;
  requiresDiscardEffect: boolean;
}
export interface LuaEffect {
  key: string;
  type: string[];
  event: string[];
  range: string[];
  categories: string[];
  flags: string[];
  limit: string | null;
  condition?: LuaCallback;
  cost?: LuaCallback;
  target?: LuaCallback;
  operation?: LuaCallback;
}
export interface GraphCard {
  cardId: number;
  effects: LuaEffect[];
  source: 'mdpro-lua';
}
export interface EffectGraphIndex {
  version: number;
  source: string;
  format: 'hat';
  pool: number;
  indexed: number;
  cards: Record<string, GraphCard>;
}
export interface GraphLink {
  id: number;
  effect: string;
  relation: 'effect-discard' | 'cost-discard' | 'grave-setup' | 'grave-recursion';
  excluded: boolean;
}
const unique = (values: string[]) => [...new Set(values)].sort();
const tokens = (line: string, prefix: string) =>
  unique(line.match(new RegExp('\\b' + prefix + '[A-Z0-9_]+', 'g')) ?? []);
function callback(name: string, body: string): LuaCallback {
  const calls = unique([...body.matchAll(/\bDuel\.(\w+)\s*\(/g)].map((m) => m[1]));
  const discardLines = body
    .split(/\r?\n/)
    .filter(
      (l) => /Duel\.(?:DiscardHand|SendtoGrave)\s*\(/.test(l) && l.includes('REASON_DISCARD'),
    );
  const discard = discardLines.some((l) => l.includes('REASON_COST'))
    ? 'cost'
    : discardLines.some((l) => l.includes('REASON_SPSUMMON'))
      ? 'summon'
      : discardLines.some((l) => l.includes('REASON_EFFECT'))
        ? 'effect'
        : null;
  const requiresDiscardEffect =
    /IsPreviousLocation\(\s*LOCATION_HAND\s*\)/.test(body) &&
    ((/\bREASON_DISCARD\b/.test(body) && /\bREASON_EFFECT\b/.test(body)) ||
      /bit\.band\(\s*r\s*,\s*0x4040\s*\)\s*==\s*0x4040/i.test(body));
  return {
    name,
    calls,
    zones: tokens(body, 'LOCATION_'),
    reasons: tokens(body, 'REASON_'),
    filters: unique([
      ...tokens(body, 'RACE_'),
      ...tokens(body, 'ATTRIBUTE_'),
      ...tokens(body, 'TYPE_'),
    ]),
    discard,
    requiresDiscardEffect,
  };
}
export function extractLuaEffects(id: number, lua: string): GraphCard | null {
  if (typeof lua !== 'string' || lua.length > 200000) return null;
  // Preserve only structural expressions/call names. No execution, generated Lua or original script text.
  const cleaned = lua.replace(/--\[\[[\s\S]*?\]\]/g, '').replace(/--[^\r\n]*/g, '');
  const functions = [...cleaned.matchAll(/^(?:local\s+)?function\s+([\w.]+)\s*\(/gm)];
  const initial = functions.findIndex((m) => m[1].endsWith('.initial_effect'));
  if (initial < 0) return null;
  const fn = new Map<string, string>();
  for (let i = 0; i < functions.length; i++)
    fn.set(
      functions[i][1],
      cleaned.slice(functions[i].index, functions[i + 1]?.index ?? cleaned.length),
    );
  const body = fn.get(functions[initial][1]) ?? '';
  const effects = new Map<string, LuaEffect>(),
    registered: LuaEffect[] = [];
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    let m = /^(?:local\s+)?(\w+)\s*=\s*Effect\.CreateEffect\(/.exec(line);
    if (m) {
      effects.set(m[1], {
        key: m[1],
        type: [],
        event: [],
        range: [],
        categories: [],
        flags: [],
        limit: null,
      });
      continue;
    }
    m = /^(?:local\s+)?(\w+)\s*=\s*(\w+):Clone\(/.exec(line);
    if (m) {
      const parent = effects.get(m[2]);
      if (parent) effects.set(m[1], { ...parent, key: m[1] });
      continue;
    }
    m = /^\w+:RegisterEffect\(\s*(\w+)/.exec(line);
    if (m) {
      const e = effects.get(m[1]);
      if (e) registered.push({ ...e });
      continue;
    }
    m =
      /^(\w+):Set(Type|Code|Range|Category|Property|CountLimit|Condition|Cost|Target|Operation)\((.+)\)\s*;?$/.exec(
        line,
      );
    if (!m) continue;
    const e = effects.get(m[1]);
    if (!e) continue;
    const v = m[3],
      what = m[2];
    if (what === 'Type') e.type = tokens(v, 'EFFECT_TYPE_');
    if (what === 'Code')
      e.event = unique([...tokens(v, 'EVENT_'), ...tokens(v, 'EFFECT_'), ...tokens(v, 'PHASE_')]);
    if (what === 'Range') e.range = tokens(v, 'LOCATION_');
    if (what === 'Category') e.categories = tokens(v, 'CATEGORY_');
    if (what === 'Property') e.flags = tokens(v, 'EFFECT_FLAG_');
    if (what === 'CountLimit') e.limit = v.slice(0, 60);
    if (['Condition', 'Cost', 'Target', 'Operation'].includes(what)) {
      const key = what.toLowerCase() as 'condition' | 'cost' | 'target' | 'operation';
      if (/^[\w.]+$/.test(v)) {
        let cb = fn.get(v) ?? '';
        // Include referenced local helper filters, not unrelated effects.
        const refs = [...cb.matchAll(/\b(?:s|c\d+)\.\w+/g)].map((x) => x[0]);
        for (const ref of unique(refs)) if (ref !== v && fn.has(ref)) cb += '\n' + fn.get(ref);
        e[key] = callback(v, cb);
      }
    }
  }
  return registered.length ? { cardId: id, effects: registered, source: 'mdpro-lua' } : null;
}
export function effectLinks(
  anchor: LabCard | undefined,
  graph: EffectGraphIndex | null,
  catalog: ReadonlyMap<number, LabCard>,
): GraphLink[] {
  if (!anchor || !graph) return [];
  const source = graph.cards[anchor.id];
  if (!source) return [];
  const discardConsumer = source.effects.some(
    (e) => e.event.includes('EVENT_TO_GRAVE') && e.condition?.requiresDiscardEffect,
  );
  const gyConsumer = source.effects.some((e) => e.range.includes('LOCATION_GRAVE'));
  if (!discardConsumer && !gyConsumer) return [];
  const out: GraphLink[] = [];
  for (const c of Object.values(graph.cards)) {
    const card = catalog.get(c.cardId);
    if (!card || c.cardId === anchor.id) continue;
    for (const e of c.effects) {
      const op = e.operation,
        cost = e.cost;
      // A cost is evidence against a discard-by-effect trigger, not a synergy.
      if (discardConsumer && op?.discard === 'effect') {
        // Only reject direct conflicting known predicates, never claim remaining candidates are legal.
        if (
          op.filters.length &&
          op.filters.every((f) => f.startsWith('RACE_')) &&
          !op.filters.includes('RACE_' + (anchor.race ?? '').replace(/[^a-z]/gi, '').toUpperCase())
        )
          continue;
        out.push({ id: c.cardId, effect: e.key, relation: 'effect-discard', excluded: false });
      } else if (discardConsumer && cost?.discard === 'cost')
        out.push({ id: c.cardId, effect: e.key, relation: 'cost-discard', excluded: true });
      else if (
        gyConsumer &&
        op?.calls.includes('SendtoGrave') &&
        op.reasons.includes('REASON_EFFECT') &&
        op.zones.includes('LOCATION_DECK') &&
        !op.discard
      ) {
        out.push({ id: c.cardId, effect: e.key, relation: 'grave-setup', excluded: false });
      }
    }
  }
  return out.sort(
    (a, b) =>
      Number(a.excluded) - Number(b.excluded) || a.id - b.id || a.effect.localeCompare(b.effect),
  );
}
export interface ProtocolStudy {
  trials: number;
  handSize: number;
  noStarter: number;
  uniqueStarter: number;
  multipleStarters: number;
  recoveryNextDraw: number | null;
  recoverySample: number;
  garnetHands: number;
  exampleWeak: number[][];
  exampleRedundant: number[][];
}
export function studyProtocol(
  deck: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  markers: ReadonlySet<number>,
  seed: number,
  trials: number,
  n = 6,
  draw?: (i: number, count: number) => number[],
): ProtocolStudy | null {
  if (
    deckErrors(deck, catalog).length ||
    !Number.isInteger(trials) ||
    trials < 1 ||
    trials > 5000 ||
    !markers.size ||
    ![5, 6].includes(n)
  )
    return null;
  let zero = 0,
    one = 0,
    multiple = 0,
    recover = 0,
    garnets = 0;
  const weak: number[][] = [],
    redundant: number[][] = [];
  for (let i = 0; i < trials; i++) {
    const drawn = draw ? draw(i, n + 1) : sampleOpening(deck.main, seed, i, n + 1),
      hand = drawn.slice(0, n);
    const names = new Set(
      hand
        .filter((id) => markers.has(id))
        .map((id) => catalog.get(id)?.name.toLowerCase() ?? String(id)),
    );
    if (names.size === 0) {
      zero++;
      if (markers.has(drawn[n])) recover++;
      if (weak.length < 5) weak.push(hand);
    } else if (names.size === 1) {
      one++;
      if (weak.length < 5) weak.push(hand);
    } else {
      multiple++;
      if (redundant.length < 5) redundant.push(hand);
    }
    if (hand.some((id) => profiles.get(id)?.roles.includes('garnet'))) garnets++;
  }
  return {
    trials,
    handSize: n,
    noStarter: zero / trials,
    uniqueStarter: one / trials,
    multipleStarters: multiple / trials,
    recoveryNextDraw: zero ? recover / zero : null,
    recoverySample: zero,
    garnetHands: garnets / trials,
    exampleWeak: weak,
    exampleRedundant: redundant,
  };
}
export function validOpening(deck: LabDeck, hand: readonly number[], count: number): boolean {
  const copies = bag(deck.main);
  return hand.length === count && [...bag(hand)].every(([id, n]) => (copies.get(id) ?? 0) >= n);
}
