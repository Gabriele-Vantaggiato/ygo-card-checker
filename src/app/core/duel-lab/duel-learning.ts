import type { LabDeck, LabCard, HandReport } from './deck.models';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import { bag, deckErrors, editDeck } from './deck-rules';
import { validReplayRow } from './cpu-replay.models';
import { pairedWinDelta, type DuelOutcome } from './duel-comparison';

export type LearningObservation = {
  version: 1;
  opening: number[];
  seen: number[];
  leftHand: number[];
  retained: number[];
  ownTurns: number;
  emptyOwnTurns: number;
  lostBoard: boolean;
  rebuilt: boolean;
};
export type LearningRow = DuelOutcome & {
  deck: string;
  opponent: string;
  signature: string;
  profile: string;
  opponentProfile: string;
  training: boolean;
  guided: boolean;
  goal: number | null;
  learning: LearningObservation;
  goalObservations?: Record<string, { seen: boolean; turn: number | null }>;
};
export const deckIdentity = (d: LabDeck) =>
  JSON.stringify([d.main, d.extra, d.side].map((ids) => [...ids].sort((a, b) => a - b)));
export function opponentIdentity(d: LabDeck): string {
  // Local compact identifier, not a cryptographic anonymization guarantee.
  const key = deckIdentity(d);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}
const resultOk = (v: string) => ['win', 'loss', 'draw'].includes(v);
export function observationValid(o: unknown, main: readonly number[]): o is LearningObservation {
  if (!o || typeof o !== 'object') return false;
  const x = o as LearningObservation,
    pool = new Set(main);
  const ids = (v: unknown) =>
    Array.isArray(v) && v.length <= 60 && v.every((id) => Number.isInteger(id) && pool.has(id));
  return (
    x.version === 1 &&
    ids(x.opening) &&
    x.opening.length >= 5 &&
    x.opening.length <= 6 &&
    ids(x.seen) &&
    ids(x.leftHand) &&
    ids(x.retained) &&
    [...x.opening, ...x.leftHand, ...x.retained].every((id) => x.seen.includes(id)) &&
    [...bag(x.opening)].every(([id, n]) => n <= (bag(main).get(id) ?? 0)) &&
    Number.isInteger(x.ownTurns) &&
    x.ownTurns >= 0 &&
    x.ownTurns <= 1000 &&
    Number.isInteger(x.emptyOwnTurns) &&
    x.emptyOwnTurns >= 0 &&
    x.emptyOwnTurns <= x.ownTurns &&
    typeof x.lostBoard === 'boolean' &&
    typeof x.rebuilt === 'boolean' &&
    (!x.rebuilt || x.lostBoard)
  );
}
export function batchLearning(deck: LabDeck, opponent: LabDeck, report: unknown): LearningRow[] {
  if (!report || typeof report !== 'object') return [];
  const r = report as Record<string, unknown>;
  if (
    !['complete', 'partial'].includes(String(r['status'])) ||
    !/^[a-f0-9]{64}$/.test(String(r['simulationSignature'])) ||
    typeof r['cpuProfile'] !== 'string' ||
    typeof r['opponentCpuProfile'] !== 'string' ||
    r['replay'] === true ||
    !Array.isArray(r['results'])
  )
    return [];
  return r['results'].slice(0, 100).flatMap((row) => {
    if (!validReplayRow(row) || !resultOk(row.result)) return [];
    const observation = (row as { learning?: unknown }).learning;
    if (!observationValid(observation, deck.main)) return [];
    return [
      {
        deck: deckIdentity(deck),
        opponent: opponentIdentity(opponent),
        signature: String(r['simulationSignature']),
        profile: String(r['cpuProfile']),
        opponentProfile: String(r['opponentCpuProfile']),
        training: r['training'] === true,
        guided: r['goalPolicy'] === true,
        goal: typeof r['goalId'] === 'number' ? r['goalId'] : null,
        seed: row.seed,
        testedSeat: row.testedSeat,
        result: row.result,
        learning: observation,
        ...(typeof r['goalId'] === 'number' &&
        [...deck.main, ...deck.extra].includes(r['goalId']) &&
        typeof row.goalReached === 'boolean'
          ? {
              goalObservations: {
                [String(r['goalId'])]: { seen: row.goalReached, turn: row.goalTurn ?? null },
              },
            }
          : {}),
      },
    ];
  });
}
export function mergeLearning(old: readonly LearningRow[], incoming: readonly LearningRow[]) {
  const key = (r: LearningRow) =>
    JSON.stringify([
      r.deck,
      r.opponent,
      r.signature,
      r.profile,
      r.opponentProfile,
      r.training,
      r.guided,
      r.guided ? r.goal : null,
      r.seed,
      r.testedSeat,
      r.training ? r.learning.opening : null,
    ]);
  const map = new Map(old.map((r) => [key(r), r]));
  for (const r of incoming) {
    const prior = map.get(key(r));
    map.set(key(r), {
      ...r,
      goalObservations: { ...prior?.goalObservations, ...r.goalObservations },
    });
  }
  return [...map.values()].slice(-1200);
}
export function liveLearning(rows: readonly LearningRow[], deck: LabDeck, profile: string) {
  const id = deckIdentity(deck);
  const all = rows.filter(
    (r) =>
      r.deck === id &&
      r.profile === profile &&
      !r.guided &&
      !r.training &&
      r.opponentProfile === 'rogue-goat',
  );
  const signature = all.at(-1)?.signature;
  return all.filter((r) => r.signature === signature);
}
export function learningSummary(
  rows: readonly LearningRow[],
  deck: LabDeck,
  goalId: number | null = null,
) {
  const goalRows =
    goalId === null
      ? []
      : rows.filter((r) => typeof r.goalObservations?.[String(goalId)]?.seen === 'boolean');
  const seenGoal = goalRows.filter((r) => r.goalObservations![String(goalId)].seen);
  const wins = rows.filter((r) => r.result === 'win').length;
  const cards = [...new Set(deck.main)]
    .map((id) => {
      const seen = rows.filter((r) => r.learning.seen.includes(id));
      const retained = seen.filter((r) => r.learning.retained.includes(id));
      const left = seen.filter((r) => r.learning.leftHand.includes(id));
      const opening = rows.filter((r) => r.learning.opening.includes(id));
      const absent = rows.filter((r) => !r.learning.opening.includes(id));
      const loss = (a: LearningRow[]) =>
        a.length ? a.filter((r) => r.result === 'loss').length / a.length : null;
      return {
        id,
        seen: seen.length,
        retained: retained.length,
        left: left.length,
        opening: opening.length,
        openingLoss: loss(opening),
        absentLoss: loss(absent),
        friction: seen.length >= 4 ? retained.length / seen.length : null,
      };
    })
    .sort((a, b) => (b.friction ?? -1) - (a.friction ?? -1) || b.seen - a.seen || a.id - b.id);
  const lostBoard = rows.filter((r) => r.learning.lostBoard).length;
  return {
    games: rows.length,
    goal: {
      observed: goalRows.length,
      seen: seenGoal.length,
      winsWith: seenGoal.filter((r) => r.result === 'win').length,
      winsWithout: goalRows.filter(
        (r) => !r.goalObservations![String(goalId)].seen && r.result === 'win',
      ).length,
    },
    wins,
    opponents: new Set(rows.map((r) => r.opponent)).size,
    ownTurns: rows.reduce((a, r) => a + r.learning.ownTurns, 0),
    emptyOwnTurns: rows.reduce((a, r) => a + r.learning.emptyOwnTurns, 0),
    lostBoard,
    rebuilt: rows.filter((r) => r.learning.rebuilt).length,
    cards,
  };
}
export type HandLearning = {
  deck: string;
  markers: string;
  seed: number;
  trials: number;
  handSize: number;
  noMarker: number | null;
  cards: NonNullable<HandReport['cardObservations']>;
};
export const markerIdentity = (markers: readonly number[]) =>
  [...new Set(markers)].sort((a, b) => a - b).join(',');
export function handLearning(
  deck: LabDeck,
  markers: readonly number[],
  report: HandReport | null,
): HandLearning | null {
  if (!report?.cardObservations || !report.trials) return null;
  return {
    deck: deckIdentity(deck),
    markers: markerIdentity(markers),
    seed: report.seed,
    trials: report.trials,
    handSize: report.handSize,
    noMarker: report.openerRate === null ? null : 1 - report.openerRate,
    cards: report.cardObservations,
  };
}
export function mergeHandLearning(old: readonly HandLearning[], entry: HandLearning) {
  const key = (x: HandLearning) =>
    JSON.stringify([x.deck, x.markers, x.seed, x.trials, x.handSize]);
  return [...old.filter((x) => key(x) !== key(entry)), entry].slice(-80);
}
export function latestHandLearning(
  entries: readonly HandLearning[],
  deck: LabDeck,
  markers: readonly number[],
  handSize: number,
) {
  return (
    entries
      .filter(
        (x) =>
          x.deck === deckIdentity(deck) &&
          x.markers === markerIdentity(markers) &&
          x.handSize === handSize,
      )
      .at(-1) ?? null
  );
}
/** Preserve every other physical slot for common-random-number comparison. */
export function applyLearningSwap(
  deck: LabDeck,
  swap: LearningSwap,
  catalog: ReadonlyMap<number, LabCard>,
) {
  const zone = swap.zone ?? 'main';
  const next = editDeck(
    deck,
    zone,
    swap.add,
    swap.cut === 0 && zone === 'extra' ? null : swap.cut,
    catalog,
  );
  if (!next || deckErrors(next, catalog).length) return null;
  if (swap.cut === 0 && zone === 'extra') return next;
  next[zone] = [...deck[zone]];
  next[zone][next[zone].lastIndexOf(swap.cut)] = swap.add;
  return next;
}
export type LearningSwap = {
  cut: number;
  add: number;
  kind: 'fit' | 'ratio' | 'explore';
  zone?: 'main' | 'extra';
  axis?: 'resource' | 'body' | 'synergy' | 'ratio' | 'interaction' | 'extra';
};
export function selectLearningSwaps(
  rows: readonly LearningRow[],
  deck: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  protectedIds: ReadonlySet<number>,
  fit: readonly { cut: number; add: number }[],
  handEvidence: HandLearning | null = null,
): LearningSwap[] {
  const stats = learningSummary(rows, deck);
  const byId = new Map(stats.cards.map((r) => [r.id, r]));
  const goodCut = (id: number) => {
    const r = byId.get(id);
    return (
      !!r &&
      r.seen >= 4 &&
      r.retained >= 2 &&
      !protectedIds.has(id) &&
      !/^Rank-Up-Magic\b/i.test(catalog.get(id)?.name ?? '')
    );
  };
  const options: LearningSwap[] = fit
    .filter((v) => goodCut(v.cut))
    .map((v) => ({ ...v, kind: 'fit' }));
  const counts = bag(deck.main);
  const openingFriction = (id: number) => {
    const x = handEvidence?.cards.find((c) => c.id === id);
    if (!x || !x.seen || handEvidence?.noMarker == null) return 0;
    return x.noMarker / x.seen - handEvidence.noMarker;
  };
  // Explore copy ratios without deleting a named engine piece. Still just a hypothesis:
  // a held trap might be correct play, so only a new paired duel sample can recommend it.
  for (const a of stats.cards.filter((r) => goodCut(r.id) && (counts.get(r.id) ?? 0) > 1)) {
    const from = catalog.get(a.id);
    for (const b of stats.cards.filter(
      (r) => r.id !== a.id && r.seen >= 4 && r.left / r.seen >= 0.5,
    )) {
      const to = catalog.get(b.id);
      if (!from || !to || from.type !== to.type || from.race !== to.race || from.level !== to.level)
        continue;
      const roles = profiles.get(a.id)?.roles ?? [];
      if (roles.some((role) => !profiles.get(b.id)?.roles.includes(role))) continue;
      if ((a.friction ?? 0) <= (b.friction ?? 1)) continue;
      options.push({ cut: a.id, add: b.id, kind: 'ratio' });
    }
  }
  return [...new Map(options.map((x) => [x.cut + ':' + x.add, x])).values()]
    .filter((x) => {
      const next = applyLearningSwap(deck, x, catalog);
      return next && !deckErrors(next, catalog).length;
    })
    .sort(
      (a, b) =>
        (byId.get(b.cut)?.friction ?? 0) - (byId.get(a.cut)?.friction ?? 0) ||
        openingFriction(b.cut) - openingFriction(a.cut) ||
        Number(b.kind === 'fit') - Number(a.kind === 'fit') ||
        a.cut - b.cut ||
        a.add - b.add,
    )
    .slice(0, 8);
}
/** Reuse comparable, completed samples to avoid repeatedly proposing rejected ratios. */
export function rejectedLearningSwap(
  rows: readonly LearningRow[],
  deck: LabDeck,
  variant: LabDeck,
  profile: string,
) {
  const base = liveLearning(rows, deck, profile),
    next = liveLearning(rows, variant, profile);
  if (!base.length || !next.length || base[0].signature !== next[0].signature) return false;
  const opponents = [...new Set(base.map((r) => r.opponent))];
  const matched = opponents
    .map((opponent) =>
      pairedWinDelta(
        base.filter((r) => r.opponent === opponent),
        next.filter((r) => r.opponent === opponent),
      ),
    )
    .filter((r) => r.count >= 4);
  const count = matched.reduce((n, r) => n + r.count, 0);
  const delta = matched.reduce((n, r) => n + (r.delta ?? 0) * r.count, 0);
  return (
    matched.length >= 3 &&
    count >= 12 &&
    (delta <= 0 || matched.some((r) => (r.delta ?? 0) <= -0.5))
  );
}
export function evaluateLearningComparison(
  pairs: readonly {
    base: readonly DuelOutcome[];
    variant: readonly DuelOutcome[];
    expected: number;
  }[],
) {
  const matchups = pairs.map((p) => ({
    ...pairedWinDelta(p.base, p.variant),
    expected: p.expected,
  }));
  const count = matchups.reduce((a, r) => a + r.count, 0);
  const expected = matchups.reduce((a, r) => a + r.expected, 0);
  const baseRate = count
    ? matchups.reduce((a, r) => a + (r.baseRate ?? 0) * r.count, 0) / count
    : null;
  const variantRate = count
    ? matchups.reduce((a, r) => a + (r.variantRate ?? 0) * r.count, 0) / count
    : null;
  const delta = baseRate !== null && variantRate !== null ? variantRate - baseRate : null;
  // Small tests are provisional. Do not select by boss rate or silently accept failures.
  return {
    matchups,
    count,
    expected,
    baseRate,
    variantRate,
    delta,
    promising:
      matchups.length >= 3 &&
      count === expected &&
      count >= 12 &&
      delta !== null &&
      delta > 0 &&
      matchups.every((r) => (r.delta ?? -1) >= 0),
  };
}
