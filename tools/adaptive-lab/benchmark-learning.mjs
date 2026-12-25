import { readFileSync, writeFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  recommend,
  editDeck,
} from '../../src/app/core/duel-lab/deck-engine.ts';
import { reviewDeckFit } from '../../src/app/core/duel-lab/deck-fit-helper.ts';
import { cyclicPlan } from '../../src/app/core/duel-lab/cycle-construction.ts';
import {
  applyLearningSwap,
  batchLearning,
  mergeLearning,
  learningSummary,
  selectLearningSwaps,
  evaluateLearningComparison,
} from '../../src/app/core/duel-lab/duel-learning.ts';
import { runBatch } from '../rogue-duel/benchmark.mjs';
import { validateJob } from '../rogue-duel/common.mjs';
import assert from 'node:assert/strict';
const dir = process.env.ROGUE_DUEL_ENGINE;
if (!dir) throw Error('ROGUE_DUEL_ENGINE required');
const j = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p + '.json', import.meta.url)));
const c = buildHatCatalog(
  j('deck-builder/catalog'),
  j('card-knowledge/roster').roster,
  j('banlists/hat-2014-04'),
  j('card-knowledge/format-legality'),
);
const profiles = new Map(
  Object.entries(j('card-knowledge/semantic').profiles).map(([k, v]) => [+k, v]),
);
const refs = j('deck-roulette/hat').decks.filter((d) => !deckErrors(d, c).length);
const opponents = ['86929', '86526', '83776', '81727', '86532', '84122'].map((id) =>
  refs.find((r) => r.id === 'formatlibrary-' + id),
);
const goal = c.get(69757518),
  plan = cyclicPlan(goal, c, profiles, refs);
const deck = plan.recommendation.deck;
const records = [];
let rows = [];
const run = async (d, opponent, seed, games = 4) => {
  const raw = await runBatch(
    dir,
    validateJob({
      deck: d,
      opponent,
      seed,
      games,
      cpuProfile: 'rogue-goat',
      opponentCpuProfile: 'rogue-goat',
      goalPolicy: false,
    }),
    90000,
  );
  const evidence = batchLearning(d, opponent, {
    status: 'complete',
    results: raw,
    simulationSignature: 'a'.repeat(64),
    cpuProfile: 'rogue-goat',
    opponentCpuProfile: 'rogue-goat',
  });
  const complete = raw.filter((r) => ['win', 'loss', 'draw'].includes(r.result));
  assert.equal(
    evidence.length,
    complete.length,
    JSON.stringify(raw.map((r) => [r.result, r.learning, r.error])).slice(0, 2000),
  );
  rows = mergeLearning(rows, evidence);
  records.push({ opponent: opponent.name, seed, raw });
  console.log('BATCH', opponent.name, 'complete', complete.length, 'evidence', evidence.length);
  return raw;
};
for (const [i, o] of opponents.slice(0, 3).entries()) await run(deck, o, 6231 + i * 314159);
const summary = learningSummary(rows, deck);
console.log(
  'DIAGNOSIS',
  JSON.stringify({
    ...summary,
    cards: summary.cards.slice(0, 8).map((x) => ({ ...x, name: c.get(x.id).name })),
  }),
);
const marks = new Set([65367484, 25259669, 18063928, 94656263, 423585, 45950291, goal.id]);
const fit = reviewDeckFit(
  deck,
  recommend(deck, goal.id, c, profiles, refs, 'main', true, 48),
  c,
  profiles,
  { markers: marks, anchor: goal.id, goal, seed: 64, handSize: 6 },
);
const swaps = selectLearningSwaps(rows, deck, c, profiles, marks, fit.swaps);
console.log(
  'SWAPS',
  JSON.stringify(
    swaps.map((r) => ({ ...r, cutName: c.get(r.cut).name, addName: c.get(r.add).name })),
  ),
);
let comparison = null;
if (swaps.length) {
  const swap = swaps[0],
    variant = applyLearningSwap(deck, swap, c);
  const pairs = [];
  for (const [i, o] of opponents.slice(0, 3).entries()) {
    const seed = 891229 + i * 314159;
    const a = await run(deck, o, seed),
      b = await run(variant, o, seed);
    pairs.push({ base: a, variant: b, expected: 4 });
  }
  comparison = evaluateLearningComparison(pairs);
  console.log('COMPARISON', JSON.stringify(comparison));
  if (comparison.promising) {
    const validation = [];
    for (const [i, o] of opponents.slice(3).entries()) {
      const seed = 992821 + i * 314159;
      const a = await run(deck, o, seed),
        b = await run(variant, o, seed);
      validation.push({ base: a, variant: b, expected: 4 });
    }
    const holdout = evaluateLearningComparison(validation);
    console.log('HOLDOUT', JSON.stringify(holdout));
    comparison = { exploration: comparison, holdout };
  }
}
if (process.argv[2])
  writeFileSync(process.argv[2], JSON.stringify({ summary, swaps, comparison, records }, null, 2));
