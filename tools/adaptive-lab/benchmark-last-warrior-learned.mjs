import fs from 'node:fs';
import { runBatch, pairing, compare } from '../rogue-duel/benchmark.mjs';
import { validateJob } from '../rogue-duel/common.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE;
const input = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const cards = JSON.parse(
  fs.readFileSync(new URL('../../src/assets/data/deck-builder/catalog.json', import.meta.url)),
);
const id = (name) => cards.find((c) => c.name === name).id;
const base = input.variant,
  candidate = { ...base, main: [...base.main] };
candidate.main[candidate.main.lastIndexOf(id('Polymerization'))] = id(
  'The Warrior Returning Alive',
);
const refs = JSON.parse(
  fs.readFileSync(new URL('../../src/assets/data/deck-roulette/hat.json', import.meta.url)),
).decks;
const tests = [
  { opponent: input.opponent, games: 100, seed: 187149 },
  ...['86929', '83776', '81727', '86532', '84122'].map((id, i) => ({
    opponent: refs.find((r) => r.id === 'formatlibrary-' + id),
    games: 12,
    seed: 912021 + i * 318713,
  })),
];
const all = [];
for (const { opponent, games, seed } of tests) {
  const job = validateJob({
    deck: base,
    opponent,
    games,
    seed,
    cpuProfile: 'hat-tactical-v2',
    opponentCpuProfile: 'rogue-goat',
    goalId: 86099788,
  });
  const bjob = validateJob({ ...job, deck: candidate });
  const a = await runBatch(dir, job, 180000);
  const b = await runBatch(dir, bjob, 180000);
  const rows = pairing(
    {
      cohort: 'last-warrior-learned',
      split: 'expanded-evaluation',
      matchup: opponent.name,
      job,
      candidate: bjob,
    },
    a,
    b,
  );
  all.push(...rows);
  console.log('MATCHUP', opponent.name, JSON.stringify(compare(rows)));
}
const summary = compare(all);
console.log(
  'TOTAL',
  JSON.stringify({
    ...summary,
    bossBase: all.filter((r) => r.baseline?.goalReached).length,
    bossVariant: all.filter((r) => r.candidate?.goalReached).length,
  }),
);
fs.writeFileSync(process.argv[3], JSON.stringify({ base, candidate, summary, rows: all }, null, 2));
