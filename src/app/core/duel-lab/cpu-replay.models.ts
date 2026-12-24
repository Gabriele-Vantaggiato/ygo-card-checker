import { type BatchCpuProfile, isBatchCpuProfile } from './cpu-profile';
import type { LabDeck } from './deck.models';
export type CpuReplayOutcome = {
  seed: number;
  testedSeat: 0 | 1;
  result: 'win' | 'loss' | 'draw' | 'capped' | 'failed';
  turns: number;
  decisions: number;
  lp: number[] | null;
  goalReached?: boolean;
  goalTurn?: number | null;
  decisionTranscriptHash: string;
};
export type CpuReplaySeries = {
  source: 'adaptive' | 'intent';
  label: string;
  deck: LabDeck;
  opponent: LabDeck;
  opponentName: string;
  cpuProfile: BatchCpuProfile;
  opponentCpuProfile: BatchCpuProfile;
  goalId: number | null;
  goalPolicy: boolean;
  engineVersion: string;
  simulationSignature: string;
  maxTurns: number;
  maxDecisions: number;
  rows: CpuReplayOutcome[];
};
export type CpuReplaySelection = { series: CpuReplaySeries; index: number };
export type ReplayFieldCard = {
  code: number | null;
  position: number;
  atk: number | null;
  def: number | null;
};
export type ReplayPlayer = {
  handCount: number;
  deckCount: number;
  extraCount: number;
  hand?: (number | null)[];
  monsters: (ReplayFieldCard | null)[];
  spells: (ReplayFieldCard | null)[];
  grave: (number | null)[];
  banished: (number | null)[];
};
export type ReplayFrame = {
  decision: number;
  actor: 0 | 1 | null;
  action: string;
  prompt: string;
  turn: number;
  phase: string;
  player: 0 | 1;
  lp: number[] | null;
  own: ReplayPlayer;
  enemy: ReplayPlayer;
};
export type CpuReplayTrace = {
  schema: 1;
  source: 'edopro-observed-state';
  seat: 0 | 1;
  frames: ReplayFrame[];
  totalObservedFrames: number;
  omittedFrames: number;
  captureError?: string;
};
export type CpuReplayReport = {
  engineVersion: string;
  simulationSignature: string;
  outcome: CpuReplayOutcome;
  trace: CpuReplayTrace | null;
  matched: boolean;
  issues: string[];
};
const hex = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const int = (v: unknown, min: number, max: number) =>
  Number.isInteger(v) && Number(v) >= min && Number(v) <= max;
const cardCode = (v: unknown) => v === null || int(v, 1, 0xffffffff);
const lp = (v: unknown) =>
  v === null || (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite));
export function validReplayRow(v: unknown): v is CpuReplayOutcome {
  if (!v || typeof v !== 'object') return false;
  const r = v as CpuReplayOutcome;
  return (
    int(r.seed, 0, 0xffffffff) &&
    [0, 1].includes(r.testedSeat) &&
    ['win', 'loss', 'draw', 'capped', 'failed'].includes(r.result) &&
    int(r.turns, 0, 1000) &&
    int(r.decisions, 0, 20000) &&
    lp(r.lp) &&
    hex(r.decisionTranscriptHash) &&
    (r.goalReached === undefined || typeof r.goalReached === 'boolean') &&
    (r.goalTurn === undefined || r.goalTurn === null || int(r.goalTurn, 1, 1000))
  );
}
export function replayRows(items: unknown): CpuReplayOutcome[] {
  if (!Array.isArray(items)) return [];
  // Whitelist only public summary fields. No raw prompts, responses, hidden opponent state or engine errors.
  return items
    .filter(validReplayRow)
    .slice(0, 100)
    .map((r) => ({
      seed: r.seed,
      testedSeat: r.testedSeat,
      result: r.result,
      turns: r.turns,
      decisions: r.decisions,
      lp: r.lp ? [...r.lp] : null,
      decisionTranscriptHash: r.decisionTranscriptHash,
      ...(r.goalReached !== undefined
        ? { goalReached: r.goalReached, goalTurn: r.goalTurn ?? null }
        : {}),
    }));
}
export function validReplaySeries(v: unknown): v is CpuReplaySeries {
  if (!v || typeof v !== 'object') return false;
  const s = v as CpuReplaySeries;
  const ids = (v: unknown, n: number, min = 0) =>
    Array.isArray(v) && v.length >= min && v.length <= n && v.every((id) => int(id, 1, 0xffffffff));
  const deck = (d: LabDeck) => !!d && ids(d.main, 60, 40) && ids(d.extra, 15) && ids(d.side, 15);
  return (
    ['adaptive', 'intent'].includes(s.source) &&
    typeof s.label === 'string' &&
    s.label.length <= 180 &&
    typeof s.opponentName === 'string' &&
    s.opponentName.length <= 180 &&
    deck(s.deck) &&
    deck(s.opponent) &&
    isBatchCpuProfile(s.cpuProfile) &&
    isBatchCpuProfile(s.opponentCpuProfile) &&
    (s.goalId === null ||
      (int(s.goalId, 1, 0xffffffff) && [...s.deck.main, ...s.deck.extra].includes(s.goalId))) &&
    typeof s.goalPolicy === 'boolean' &&
    typeof s.engineVersion === 'string' &&
    s.engineVersion.length <= 30 &&
    hex(s.simulationSignature) &&
    int(s.maxTurns, 1, 200) &&
    int(s.maxDecisions, 1, 20000) &&
    Array.isArray(s.rows) &&
    s.rows.length >= 1 &&
    s.rows.length <= 100 &&
    s.rows.every(validReplayRow)
  );
}
export function validReplaySelection(v: unknown): v is CpuReplaySelection {
  if (!v || typeof v !== 'object') return false;
  const x = v as CpuReplaySelection;
  return validReplaySeries(x.series) && int(x.index, 0, x.series.rows.length - 1);
}
export function validReplayTrace(v: unknown, seat: 0 | 1): v is CpuReplayTrace {
  if (!v || typeof v !== 'object') return false;
  const t = v as CpuReplayTrace;
  const array = (v: unknown, max: number) => Array.isArray(v) && v.length <= max;
  const field = (c: ReplayFieldCard | null, enemy: boolean) =>
    c === null ||
    (!!c &&
      cardCode(c.code) &&
      int(c.position, 0, 255) &&
      (c.atk === null || Number.isFinite(c.atk)) &&
      (c.def === null || Number.isFinite(c.def)) &&
      (!enemy || (c.position & 5) !== 0 || (c.code === null && c.atk === null && c.def === null)));
  const person = (p: ReplayPlayer, enemy: boolean) =>
    !!p &&
    int(p.handCount, 0, 90) &&
    int(p.deckCount, 0, 90) &&
    int(p.extraCount, 0, 30) &&
    Object.keys(p).every((k) =>
      [
        'handCount',
        'deckCount',
        'extraCount',
        'monsters',
        'spells',
        'grave',
        'banished',
        ...(enemy ? [] : ['hand']),
      ].includes(k),
    ) &&
    (enemy ? !Object.hasOwn(p, 'hand') : array(p.hand, 90) && p.hand!.every(cardCode)) &&
    array(p.monsters, 7) &&
    p.monsters.every((c) => field(c, enemy)) &&
    array(p.spells, 8) &&
    p.spells.every((c) => field(c, enemy)) &&
    array(p.grave, 90) &&
    p.grave.every(cardCode) &&
    array(p.banished, 90) &&
    p.banished.every(cardCode);
  return (
    t.schema === 1 &&
    t.source === 'edopro-observed-state' &&
    t.seat === seat &&
    array(t.frames, 221) &&
    int(t.totalObservedFrames, t.frames.length, 20001) &&
    t.omittedFrames === t.totalObservedFrames - t.frames.length &&
    (t.captureError === undefined || typeof t.captureError === 'string') &&
    t.frames.every(
      (f, i) =>
        !!f &&
        int(f.decision, 0, 20000) &&
        (i === 0 || f.decision > t.frames[i - 1].decision) &&
        int(f.turn, 1, 1000) &&
        [null, 0, 1].includes(f.actor) &&
        [0, 1].includes(f.player) &&
        typeof f.phase === 'string' &&
        f.phase.length <= 20 &&
        typeof f.action === 'string' &&
        f.action.length <= 30 &&
        typeof f.prompt === 'string' &&
        f.prompt.length <= 40 &&
        lp(f.lp) &&
        person(f.own, false) &&
        person(f.enemy, true),
    )
  );
}
export function compareOutcome(expected: CpuReplayOutcome, observed: CpuReplayOutcome): string[] {
  const fields = [
    'seed',
    'testedSeat',
    'result',
    'turns',
    'decisions',
    'lp',
    'goalReached',
    'goalTurn',
    'decisionTranscriptHash',
  ] as const;
  return fields.filter(
    (k) => JSON.stringify(expected[k] ?? null) !== JSON.stringify(observed[k] ?? null),
  );
}

export function replaySeriesFromReport(
  input: {
    source: CpuReplaySeries['source'];
    label: string;
    deck: LabDeck;
    opponent: LabDeck;
    opponentName: string;
  },
  body: unknown,
): CpuReplaySeries | null {
  if (!body || typeof body !== 'object') return null;
  const r = body as Partial<CpuReplaySeries> & {
    results?: unknown;
    training?: boolean;
    replay?: boolean;
  };
  if (r.training || r.replay) return null;
  const series = {
    ...input,
    label: input.label.slice(0, 180),
    opponentName: input.opponentName.slice(0, 180),
    deck: { main: [...input.deck.main], extra: [...input.deck.extra], side: [...input.deck.side] },
    opponent: {
      main: [...input.opponent.main],
      extra: [...input.opponent.extra],
      side: [...input.opponent.side],
    },
    engineVersion: r.engineVersion,
    simulationSignature: r.simulationSignature,
    cpuProfile: r.cpuProfile,
    opponentCpuProfile: r.opponentCpuProfile,
    goalId: r.goalId ?? null,
    goalPolicy: r.goalPolicy === true,
    maxTurns: r.maxTurns,
    maxDecisions: r.maxDecisions,
    rows: replayRows(r.results),
  };
  return validReplaySeries(series) ? series : null;
}
