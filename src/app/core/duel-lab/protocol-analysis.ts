import { type CpuReplaySeries, validReplaySeries } from './cpu-replay.models';
import {
  type LabDeck,
  type LabCard,
  type ReferenceDeck,
  type HandReport,
  sampleOpening,
  evaluateHands,
  modeledGoalAccess,
  directRank4Blueprint,
  rank4Blueprint,
  rankUpRoutes,
  recommend,
  deckErrors,
  bag,
} from './deck-engine';
import { summonRequirement, requirementLabel } from './summon-requirements';
import { nativeBlueprint, nativeMarkers, nativeRouteLabel } from './native-planner';
import { darkMagicianDirectRate } from './anchor-diagnostics';
import { planAnchor, type AnchorPlan } from './anchor-planner';
import { studyProtocol } from './effect-graph';
import { bujinBlueprint, BUJIN_YAMATO, BUJIN_MARKERS, bujinMetrics } from './bujin-blueprint';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import type { Decklist, DecklistCard } from '../../models/decklist.model';

export type ProtocolCatalog = {
  cards: ReadonlyMap<number, LabCard>;
  profiles: ReadonlyMap<number, SemanticCardProfile>;
  opponents: readonly ReferenceDeck[];
  trainingOpponents?: readonly ReferenceDeck[];
  aliases?: Readonly<Record<string, string>>;
  families?: Readonly<Record<string, readonly [string | null, string | null]>>;
};
export type ProtocolRisk = {
  noMarker: number | null;
  singleName: number | null;
  diversifiedNames: number | null;
  noExtenderTag: number | null;
  noBreakerTag: number | null;
  recoveryNextDraw: number | null;
  recoverySample: number;
  garnetHands: number | null;
  /** How often an opening contains this name and no other marked starter name. */
  bottlenecks: { id: number; name: string; share: number }[];
};
export interface ProtocolCandidate {
  id: number;
  name: string;
  section: 'main' | 'extra';
  reasons: string[];
}
export interface ProtocolRoute {
  spell: string;
  bridges: string[];
  description: string;
  english: string;
}
export type ProtocolMatch = {
  opponentId: string;
  opponentName: string;
  cpuProfile: string;
  engineVersion: string;
  seed: number;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  capped: number;
  failed: number;
  played: number;
  winRate: number | null;
  goalRate: number | null;
  averageTurns: number | null;
  replay?: CpuReplaySeries;
  goalPolicy?: boolean;
};
export interface ProtocolSnapshot {
  /** Immutable snapshot of all sections: not a reference to the current editable decklist. */
  deck: LabDeck;
  goalId: number | null;
  goalName: string | null;
  source: 'saved' | 'blueprint' | 'adaptive';
  format: 'hat';
  markers: number[];
  report: HandReport;
  risks: ProtocolRisk;
  routes: ProtocolRoute[];
  access: number | null;
  /** v2 uses Lua-indexed Xyz material requirements; old snapshots are not comparable. */
  accessModel?: 2;
  planKind?: AnchorPlan['kind'];
  planNotes?: string[];
  planEnglishNotes?: string[];
  directDarkMagician?: number | null;
  candidates: ProtocolCandidate[];
  matches: ProtocolMatch[];
}
/** CPU observes face-up own monster positions only. Spells/traps are deck anchors, not observed bosses. */
export function observedMonsterGoal(goal: LabCard | undefined): number | null {
  return goal && /Monster|Tuner/i.test(goal.type) ? goal.id : null;
}
export function normalizedSeedName(value: string): string {
  return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
export function resolveGoal(
  value: string,
  catalog: ReadonlyMap<number, LabCard>,
  aliases: Readonly<Record<string, string>> = {},
): LabCard | null {
  const name = normalizedSeedName(value);
  if (name === 'bujin' || name === 'bujin cycle') return catalog.get(BUJIN_YAMATO) ?? null;
  if (/^\d{1,10}$/.test(name)) return catalog.get(Number(name)) ?? null;
  const number = /^(?:number\s+|numero\s+)?c\s*(\d{1,3})$/.exec(name);
  if (number)
    return (
      [...catalog.values()].find((c) =>
        new RegExp('^Number C' + number[1] + ':', 'i').test(c.name),
      ) ?? null
    );
  const exact = [...catalog.values()].find(
    (c) => normalizedSeedName(c.name) === name || normalizedSeedName(aliases[c.id] ?? '') === name,
  );
  if (exact) return exact;
  const partial = [...catalog.values()].filter(
    (c) =>
      normalizedSeedName(c.name).includes(name) ||
      normalizedSeedName(aliases[c.id] ?? '').includes(name),
  );
  return name.length >= 4 && partial.length === 1 ? partial[0] : null;
}
export function deckFromSections(
  d: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  name: string,
  id: string,
): Decklist {
  const cards: DecklistCard[] = [];
  for (const section of ['main', 'extra', 'side'] as const)
    for (const [cardId, quantity] of bag(d[section])) {
      const card = catalog.get(cardId);
      if (!card) throw Error('Carta assente dal catalogo HAT: ' + cardId);
      cards.push({
        id: card.id,
        name: card.name,
        type: card.type,
        imageUrlSmall: card.imageSmall ?? null,
        quantity,
        section,
      });
    }
  return { id, name, updatedAt: new Date().toISOString(), cards };
}
export function suggestedMarkers(
  d: LabDeck,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  blueprint = false,
): number[] {
  // Same explicit marker criterion used by the Adaptive supported Rank-4 blueprint. These are markers, not guaranteed starters.
  if (blueprint && nativeMarkers(d).length) return nativeMarkers(d);
  if (blueprint)
    return (
      d.main.includes(BUJIN_YAMATO)
        ? BUJIN_MARKERS
        : [65367484, 25259669, 18063928, 94656263, 423585, 45950291]
    ).filter((id) => d.main.includes(id));
  return [...new Set(d.main)].filter((id) => profiles.get(id)?.roles.includes('starter'));
}
export function assessRisk(
  d: LabDeck,
  cards: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  markers: readonly number[],
  seed: number,
  trials: number,
  handSize: number,
): ProtocolRisk {
  const markerSet = new Set(markers),
    main = new Set(d.main);
  const knownExtenders = [...main].filter((id) => profiles.get(id)?.roles.includes('extender'));
  const knownBreakers = [...main].filter((id) => profiles.get(id)?.roles.includes('boardbreaker'));
  const extenders = new Set(knownExtenders),
    breakers = new Set(knownBreakers);
  const shared = studyProtocol(d, cards, profiles, markerSet, seed, trials, handSize);
  let noExtender = 0,
    noBreaker = 0;
  const sole = new Map<number, number>();
  for (let i = 0; i < trials; i++) {
    const hand = sampleOpening(d.main, seed, i, handSize);
    const present = [...new Set(hand.filter((id) => markerSet.has(id)))];
    if (present.length === 1) sole.set(present[0], (sole.get(present[0]) ?? 0) + 1);

    if (!hand.some((id) => extenders.has(id))) noExtender++;
    if (!hand.some((id) => breakers.has(id))) noBreaker++;
  }
  return {
    noMarker: shared?.noStarter ?? null,
    singleName: shared?.uniqueStarter ?? null,
    diversifiedNames: shared?.multipleStarters ?? null,
    recoveryNextDraw: shared?.recoveryNextDraw ?? null,
    recoverySample: shared?.recoverySample ?? 0,
    garnetHands: shared?.garnetHands ?? null,
    noExtenderTag: knownExtenders.length ? noExtender / trials : null,
    noBreakerTag: knownBreakers.length ? noBreaker / trials : null,
    bottlenecks: [...sole.entries()]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, 5)
      .map(([id, count]) => ({
        id,
        name: cards.get(id)?.name ?? String(id),
        share: count / trials,
      })),
  };
}
export function buildProtocol(
  d: LabDeck,
  data: ProtocolCatalog,
  opts: {
    goalId: number | null;
    source: ProtocolSnapshot['source'];
    markers: readonly number[];
    seed: number;
    trials: number;
    handSize: number;
  },
): ProtocolSnapshot {
  const issues = deckErrors(d, data.cards);
  if (issues.length) throw Error('Deck non valido per HAT: ' + issues.slice(0, 4).join(', '));
  const goal = opts.goalId === null ? undefined : data.cards.get(opts.goalId);
  if (opts.goalId !== null && (!goal || ![...d.main, ...d.extra].includes(opts.goalId)))
    throw Error('La carta obiettivo non è presente nel mazzo.');
  const markers = [...new Set(opts.markers)].filter((id) => d.main.includes(id));
  const report = evaluateHands(
    d,
    data.cards,
    new Set(markers),
    [],
    opts.seed,
    opts.trials,
    opts.handSize,
  );
  if (!report) throw Error('Simulazione Protocollo non valida (1–5000 mani).');
  const plan = goal ? planAnchor(goal, data.cards, data.profiles, data.opponents) : null;
  const samePlan =
    !!plan?.deck &&
    (['main', 'extra', 'side'] as const).every(
      (section) =>
        JSON.stringify([...d[section]].sort((a, b) => a - b)) ===
        JSON.stringify([...plan.deck![section]].sort((a, b) => a - b)),
    );
  const candidates = (['main', 'extra'] as const).flatMap((section) =>
    recommend(d, opts.goalId, data.cards, data.profiles, data.opponents, section, true, 6).map(
      (c) => ({ id: c.card.id, name: c.card.name, section, reasons: c.reasons }),
    ),
  );
  return {
    deck: { main: [...d.main], extra: [...d.extra], side: [...d.side] },
    goalId: opts.goalId,
    goalName: goal?.name ?? null,
    source: opts.source,
    format: 'hat',
    markers,
    report,
    risks: assessRisk(d, data.cards, data.profiles, markers, opts.seed, opts.trials, opts.handSize),
    routes:
      goal?.id === BUJIN_YAMATO
        ? [
            {
              spell: 'Foolish Burial / Yamato',
              bridges: ['Bujin Hirume', 'Bujin Arasuda', 'Bujinki Amaterasu'],
              description:
                'Riempie il GY; Hirume bandisce un Bujin, Arasuda può entrare dalla mano. Amaterasu richiede tre Livello 4.',
              english:
                'Fill the GY; Hirume banishes a Bujin, Arasuda can extend from hand. Amaterasu needs three Level 4.',
            },
            {
              spell: 'Bujin Regalia - The Sword / Burial',
              bridges: ['Bujincarnation', 'Lightray Sorcerer'],
              description:
                'Riciclo di banditi e GY; Bujincarnation richiede campo vuoto, Lightray tre LIGHT banditi.',
              english:
                'Recycle banished and GY resources; Bujincarnation requires an empty field, Lightray three banished LIGHTs.',
            },
          ]
        : [
            ...(goal && summonRequirement(goal)
              ? [
                  {
                    spell: nativeBlueprint(goal, data.cards)
                      ? /Fusion/i.test(goal.type)
                        ? 'Polymerization / Fusion'
                        : 'Synchro / Emergency Teleport'
                      : 'Native summon (LUA)',
                    bridges: [goal.name],
                    description:
                      nativeRouteLabel(goal, data.cards) ??
                      requirementLabel(summonRequirement(goal)),
                    english:
                      nativeRouteLabel(goal, data.cards, true) ??
                      requirementLabel(summonRequirement(goal), true),
                  },
                ]
              : []),
            ...rankUpRoutes(goal, data.cards).map((r) => ({
              spell: r.spell.name,
              bridges: r.targets.map((c) => {
                const req = summonRequirement(c);
                return req?.exact
                  ? c.name +
                      ' (' +
                      req.count +
                      '×Lv' +
                      req.level +
                      (req.race ? ' ' + req.race : '') +
                      (req.attribute ? ' ' + req.attribute : '') +
                      ')'
                  : c.name;
              }),
              description: r.description,
              english: r.english,
            })),
          ],
    ...(plan
      ? {
          planKind: plan.kind,
          planNotes: samePlan
            ? plan.notes
            : [
                'Appunti sul prototipo di riferimento; la lista corrente è differente.',
                ...plan.notes,
              ],
          planEnglishNotes: samePlan
            ? plan.englishNotes
            : [
                'Notes refer to the reference prototype; the current list differs.',
                ...plan.englishNotes,
              ],
        }
      : {}),
    ...(goal?.id === 46986414
      ? { directDarkMagician: darkMagicianDirectRate(d, opts.seed, opts.trials, opts.handSize) }
      : {}),
    accessModel: 2,
    access:
      !plan || plan.accessClaim === 'specialized-model'
        ? modeledGoalAccess(d, goal, data.cards, opts.seed, opts.trials, opts.handSize)
        : null,
    candidates,
    matches: [],
  };
}
export function blueprintForGoal(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
): LabDeck | null {
  return (
    rank4Blueprint(goal, catalog)?.deck ??
    directRank4Blueprint(goal, catalog)?.deck ??
    nativeBlueprint(goal, catalog)?.deck ??
    bujinBlueprint(goal, catalog)
  );
}
export function isProtocolSnapshot(value: unknown): value is ProtocolSnapshot {
  if (!value || typeof value !== 'object') return false;
  const p = value as ProtocolSnapshot;
  const ids = (v: unknown, n: number) =>
    Array.isArray(v) &&
    v.length <= n &&
    v.every((id) => Number.isSafeInteger(id) && id > 0 && id <= 0xffffffff);
  const probability = (v: unknown) => v === null || (typeof v === 'number' && v >= 0 && v <= 1);
  return (
    p.format === 'hat' &&
    ['saved', 'blueprint', 'adaptive'].includes(p.source) &&
    !!p.deck &&
    ids(p.deck.main, 60) &&
    p.deck.main.length >= 40 &&
    ids(p.deck.extra, 15) &&
    ids(p.deck.side, 15) &&
    (p.goalId === null ||
      (Number.isSafeInteger(p.goalId) && [...p.deck.main, ...p.deck.extra].includes(p.goalId))) &&
    (p.goalName === null || typeof p.goalName === 'string') &&
    (p.planKind === undefined ||
      ['specialized', 'reference', 'evidence', 'exploratory', 'unsupported'].includes(
        p.planKind,
      )) &&
    (p.directDarkMagician === undefined || probability(p.directDarkMagician)) &&
    (p.planNotes === undefined ||
      (Array.isArray(p.planNotes) && p.planNotes.every((x) => typeof x === 'string'))) &&
    (p.planEnglishNotes === undefined ||
      (Array.isArray(p.planEnglishNotes) &&
        p.planEnglishNotes.every((x) => typeof x === 'string'))) &&
    ids(p.markers, 60) &&
    p.markers.every((id) => p.deck.main.includes(id)) &&
    !!p.report &&
    Number.isInteger(p.report.trials) &&
    p.report.trials >= 1 &&
    p.report.trials <= 5000 &&
    Number.isInteger(p.report.seed) &&
    Number.isInteger(p.report.handSize) &&
    p.report.handSize >= 1 &&
    p.report.handSize <= 6 &&
    !!p.risks &&
    [
      p.risks.noMarker,
      p.risks.singleName,
      p.risks.diversifiedNames,
      p.risks.noExtenderTag,
      p.risks.noBreakerTag,
      p.risks.recoveryNextDraw,
      p.risks.garnetHands,
      p.access,
    ].every(probability) &&
    Array.isArray(p.risks.bottlenecks) &&
    p.risks.bottlenecks.length <= 5 &&
    p.risks.bottlenecks.every(
      (r) => Number.isInteger(r.id) && typeof r.name === 'string' && probability(r.share),
    ) &&
    Array.isArray(p.routes) &&
    p.routes.length <= 10 &&
    p.routes.every(
      (r) =>
        typeof r.spell === 'string' &&
        Array.isArray(r.bridges) &&
        r.bridges.length <= 250 &&
        r.bridges.every((b) => typeof b === 'string') &&
        typeof r.description === 'string' &&
        typeof r.english === 'string',
    ) &&
    Array.isArray(p.candidates) &&
    p.candidates.length <= 12 &&
    p.candidates.every(
      (c) =>
        Number.isInteger(c.id) &&
        typeof c.name === 'string' &&
        ['main', 'extra'].includes(c.section) &&
        Array.isArray(c.reasons) &&
        c.reasons.every((r) => typeof r === 'string'),
    ) &&
    Array.isArray(p.matches) &&
    p.matches.length <= 5 &&
    p.matches.every(
      (m) =>
        typeof m.opponentId === 'string' &&
        typeof m.opponentName === 'string' &&
        typeof m.cpuProfile === 'string' &&
        typeof m.engineVersion === 'string' &&
        Number.isInteger(m.seed) &&
        Number.isInteger(m.games) &&
        m.games >= 1 &&
        m.games <= 10 &&
        [m.wins, m.losses, m.draws, m.capped, m.failed, m.played].every(
          (n) => Number.isInteger(n) && n >= 0,
        ) &&
        m.wins + m.losses + m.draws === m.played &&
        m.played + m.capped + m.failed === m.games &&
        probability(m.winRate) &&
        probability(m.goalRate) &&
        (m.averageTurns === null || (typeof m.averageTurns === 'number' && m.averageTurns >= 0)) &&
        (m.replay === undefined || validReplaySeries(m.replay)) &&
        (m.goalPolicy === undefined || typeof m.goalPolicy === 'boolean'),
    )
  );
}
