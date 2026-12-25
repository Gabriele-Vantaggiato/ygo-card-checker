/** Independent paired deck-fit smoke: no goal policy, both seats, same CPU and opponents.
 * Run with ROGUE_DUEL_ENGINE=<authorized local runtime> node --import tsx ...
 * Optional JSON output path; no production promotion and no source/media copied. */
import fs from 'node:fs';
import { Worker } from 'node:worker_threads';
import { asset, read, validateJob, checkEngine } from '../rogue-duel/common.mjs';
import { compare, deckHash } from '../rogue-duel/benchmark.mjs';
import { buildHatCatalog, deckErrors, editDeck } from '../../src/app/core/duel-lab/deck-rules.ts';
import { planAnchor } from '../../src/app/core/duel-lab/anchor-planner.ts';
import { recommend } from '../../src/app/core/duel-lab/synergy-recommender.ts';
import { reviewDeckFit } from '../../src/app/core/duel-lab/deck-fit-helper.ts';

const dir = process.env.ROGUE_DUEL_ENGINE;
if (!dir) throw Error('Set ROGUE_DUEL_ENGINE to authorized local engine');
const catalog = buildHatCatalog(
  read(asset('deck-builder/catalog.json')),
  read(asset('card-knowledge/roster.json')).roster,
  read(asset('banlists/hat-2014-04.json')),
  read(asset('card-knowledge/format-legality.json')),
);
const profiles = new Map(
  Object.entries(read(asset('card-knowledge/semantic.json')).profiles).map(([id, p]) => [
    Number(id),
    p,
  ]),
);
const refs = read(asset('deck-roulette/hat.json')).decks.filter(
  (d) => !deckErrors(d, catalog).length,
);
// Chosen before observing results: varied types/engines, not selected by successful swaps.
const anchorNames = [
  'Number C5: Chaos Chimera Dragon',
  'Bujinki Amaterasu',
  'Dark Magician',
  'Grapha, Dragon Lord of Dark World',
  'Scrap Dragon',
  'Fire King High Avatar Garunix',
  'Number 103: Ragnazero',
  'Fortune Lady Dark',
  'Yubel',
  'Destiny HERO - Plasma',
  'Hieratic Dragon King of Atum',
  'Naturia Beast',
];
const opponentIds = ['86929', '86526', '83776', '81727', '86532', '84122'];
const opponents = opponentIds.map((id) => refs.find((r) => r.id === 'formatlibrary-' + id));
if (opponents.some((x) => !x)) throw Error('Missing predeclared opponent');
const fixtures = [];
for (const name of anchorNames) {
  const goal = [...catalog.values()].find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!goal) {
    fixtures.push({ name, reason: 'not in catalog' });
    continue;
  }
  const plan = planAnchor(goal, catalog, profiles, refs);
  if (!plan.deck) {
    fixtures.push({ name, goal: goal.id, reason: 'no baseline plan' });
    continue;
  }
  const candidates = recommend(plan.deck, goal.id, catalog, profiles, refs, 'main', true, 48);
  const review = reviewDeckFit(plan.deck, candidates, catalog, profiles, {
    markers: new Set(plan.markers),
    anchor: goal.id,
    goal,
    seed: 64,
    handSize: 6,
  });
  const swap = review.swaps[0];
  const variant = swap && editDeck(plan.deck, 'main', swap.add, swap.cut, catalog);
  fixtures.push({
    name,
    goal: goal.id,
    kind: plan.kind,
    baseline: plan.deck,
    ...(variant
      ? { variant, swap, baselineHash: deckHash(plan.deck), variantHash: deckHash(variant) }
      : { reason: 'helper abstained' }),
  });
}
console.log(
  JSON.stringify(
    fixtures.map((f) => ({
      name: f.name,
      reason: f.reason,
      swap: f.swap && [catalog.get(f.swap.cut)?.name, catalog.get(f.swap.add)?.name],
    })),
  ),
);
const batch = Number(process.env.BENCH_GAMES_PER_ARM || 2);
if (!Number.isInteger(batch) || batch < 2 || batch > 8 || batch % 2)
  throw Error('Use 2, 4, 6 or 8 games');
function run(deck, opponent) {
  const job = validateJob({
    deck,
    opponent,
    seed: 982451653,
    games: batch,
    maxTurns: 40,
    maxDecisions: 2500,
    cpuProfile: 'rogue-goat',
    opponentCpuProfile: 'rogue-goat',
    goalPolicy: false,
  });
  return new Promise((resolve) => {
    const w = new Worker(new URL('../rogue-duel/worker.mjs', import.meta.url), {
      workerData: { dir, job },
    });
    const results = [];
    let finished = false;
    const complete = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      void w.terminate();
      resolve(results);
    };
    const timer = setTimeout(complete, 90000);
    w.on('message', (m) => {
      if (m.result) results.push(m.result);
      if (m.done || m.fatal) complete();
    });
    w.on('error', complete);
    w.on('exit', complete);
  });
}
const rows = [];
const jobs = fixtures.filter((f) => f.variant).flatMap((f) => opponents.map((o) => [f, o]));
let cursor = 0;
async function lane() {
  while (cursor < jobs.length) {
    const [f, o] = jobs[cursor++];
    // Run each arm sequentially within a lane under the same runtime.
    const a = await run(f.baseline, o),
      b = await run(f.variant, o);
    for (let i = 0; i < batch; i++) {
      const seed = (982451653 + Math.imul(Math.floor(i / 2), 0x9e3779b9)) >>> 0;
      const arm = (rr) => rr.find((r) => r.seed === seed && r.testedSeat === i % 2);
      rows.push({
        matchup: f.name + ' vs ' + o.archetype,
        seed,
        seat: i % 2,
        baseline: arm(a),
        candidate: arm(b),
      });
    }
    console.log(
      f.name +
        ' vs ' +
        o.archetype +
        ': ' +
        a.map((r) => r.result).join(',') +
        ' -> ' +
        b.map((r) => r.result).join(','),
    );
  }
}
await Promise.all([lane(), lane()]);
rows.sort((a, b) => a.matchup.localeCompare(b.matchup) || a.seed - b.seed || a.seat - b.seat);
const summary = compare(rows);
const output = { runtime: checkEngine(dir), fixtures, opponents, rows, summary };
if (process.env.BENCH_REPORT)
  fs.writeFileSync(process.env.BENCH_REPORT, JSON.stringify(output, null, 2));
console.log(JSON.stringify(summary, null, 2));
