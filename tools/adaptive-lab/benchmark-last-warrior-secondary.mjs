import fs from 'node:fs';
import { runBatch, pairing, compare } from '../rogue-duel/benchmark.mjs';
import { validateJob } from '../rogue-duel/common.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE;
const raw = JSON.parse(fs.readFileSync(process.argv[2]));
const refs = JSON.parse(
  fs.readFileSync(new URL('../../src/assets/data/deck-roulette/hat.json', import.meta.url)),
).decks;
const variants = raw.configs.filter((c) => c.name !== 'Fusion Gate lock');
const results = new Map();
for (const [i, id] of ['81727', '86532', '84122'].entries()) {
  const opponent = refs.find((r) => r.id === 'formatlibrary-' + id);
  const job = validateJob({
    deck: raw.base,
    opponent,
    seed: 823229 + i * 314159,
    games: 12,
    cpuProfile: 'hat-tactical-v2',
    opponentCpuProfile: 'rogue-goat',
    goalId: 86099788,
  });
  const a = await runBatch(dir, job, 120000);
  for (const c of variants) {
    const jobB = validateJob({ ...job, deck: c.deck });
    const b = await runBatch(dir, jobB, 120000);
    const pairs = pairing(
      {
        cohort: 'last-warrior',
        split: 'second-fixed-candidate-holdout',
        matchup: opponent.name,
        job,
        candidate: jobB,
      },
      a,
      b,
    );
    results.set(c.name, [...(results.get(c.name) || []), ...pairs]);
    console.log(c.name, opponent.name, JSON.stringify(compare(pairs)));
  }
}
const summary = Object.fromEntries(
  [...results].map(([n, pairs]) => [
    n,
    {
      ...compare(pairs),
      bossBase: pairs.filter((r) => r.baseline?.goalReached).length,
      bossVariant: pairs.filter((r) => r.candidate?.goalReached).length,
    },
  ]),
);
console.log('FINAL', JSON.stringify(summary));
fs.writeFileSync(
  process.argv[3],
  JSON.stringify({ summary, pairs: Object.fromEntries(results) }, null, 2),
);
