import fs from 'node:fs';
import { asset, read, validateJob, checkEngine, defaultEngine } from './common.mjs';
import { strategyDecks } from './strategy-decks.fixture.mjs';
import { runBatch, pairing, compare, compact, fingerprint } from './benchmark.mjs';
import { YGORD_0268_TRAINING } from '../../src/app/core/duel-lab/training-opponents.ts';
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const dir = arg('--engine', process.env.ROGUE_DUEL_ENGINE || defaultEngine());
const games = Number(arg('--games', '4'));
if (![2, 4, 6, 8].includes(games)) throw Error('games must be 2, 4, 6, or 8');
const refs = read(asset('deck-roulette/hat.json')).decks;
const find = (id) => refs.find((d) => d.id === 'formatlibrary-' + id);
const cases = [
  ['dark-world / forest', strategyDecks['hat-dark-world-v1'], YGORD_0268_TRAINING[0]],
  ['scrap / jackal', strategyDecks['hat-scrap-v1'], YGORD_0268_TRAINING[1]],
  ['astral / ocean', strategyDecks['hat-astral-v1'], YGORD_0268_TRAINING[2]],
  ['bujin / sebek', find(52670), YGORD_0268_TRAINING[3]],
  ['mermail / historical', find(83776), find(86526)],
  ['fire-king / historical', find(49865), find(86532)],
];
const signature = fingerprint(dir),
  rows = [];
for (const [i, [name, deck, opponent]] of cases.entries()) {
  const job = validateJob({
    deck,
    opponent,
    games,
    seed: (4096 + Math.imul(i, 0x85ebca6b)) >>> 0,
    cpuProfile: 'hat-tactical-v1',
    opponentCpuProfile: 'rogue-goat',
  });
  const candidate = validateJob({ ...job, cpuProfile: 'hat-tactical-v2' });
  const [a, b] = await Promise.all([runBatch(dir, job, 90000), runBatch(dir, candidate, 90000)]);
  const paired = pairing(
    { cohort: '0268', split: 'development', matchup: name, job, candidate },
    a,
    b,
  );
  rows.push(...paired);
  console.error(name, JSON.stringify(compare(paired)));
}
const report = {
  schema: 1,
  version: checkEngine(dir).version,
  profile: 'hat-tactical-v2',
  baseline: 'hat-tactical-v1',
  signature,
  unchanged: signature === fingerprint(dir),
  summary: compare(rows),
  rows: rows.map((r) => ({ ...r, baseline: compact(r.baseline), candidate: compact(r.candidate) })),
};
const out = arg('--out', null);
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    { version: report.version, unchanged: report.unchanged, summary: report.summary },
    null,
    2,
  ),
);
if (!report.unchanged) process.exitCode = 2;
