// Fixed, reproducible HAT tactical development cohort. Same physical decks, seed,
// alternating seat and opponent CPU in both arms. No promotion from this small pilot.
// The cohort intentionally avoids Maxx C in Main because the extracted mobile
// runtime's CHAININFO ABI is not compatible; do not generalize to Maxx C matchups.
import fs from 'node:fs';
import { asset, read, validateJob, checkEngine, defaultEngine } from './common.mjs';
import { strategyDecks } from './strategy-decks.fixture.mjs';
import { runBatch, pairing, compare, compact, deckHash, fingerprint } from './benchmark.mjs';
const arg = (k, d) => {
  const i = process.argv.indexOf(k);
  return i < 0 ? d : process.argv[i + 1];
};
const dir = arg('--engine', process.env.ROGUE_DUEL_ENGINE || defaultEngine());
const out = arg('--out', null),
  seed = Number(arg('--seed', 4096));
const games = Number(arg('--games', 6));
if (!Number.isInteger(games) || games < 2 || games > 20 || games % 2 !== 0)
  throw Error('games must be even, 2..20');
const source = read(asset('deck-roulette/hat.json')).decks;
const find = (id) => source.find((d) => d.id === 'formatlibrary-' + id);
const cases = [
  ['dark-world', strategyDecks['hat-dark-world-v1'], find(81727)],
  ['scrap', strategyDecks['hat-scrap-v1'], find(86929)],
  ['astral', strategyDecks['hat-astral-v1'], find(55885)],
  ['mermail', find(83776), find(86526)],
  ['bujin', find(52670), find(41474)],
  ['fire-king', find(49865), find(86532)],
];
const signature = fingerprint(dir);
const rows = [],
  plan = [],
  begin = Date.now();
for (const [i, [name, deck, opponent]] of cases.entries()) {
  if (!deck || !opponent || [...deck.main, ...opponent.main].includes(23434538))
    throw Error('Invalid fixed cohort ' + name);
  const job = validateJob({
    deck,
    opponent,
    games,
    seed: (seed + Math.imul(i, 0x85ebca6b)) >>> 0,
    cpuProfile: 'hat-v1',
    opponentCpuProfile: 'rogue-goat',
  });
  const candidate = validateJob({ ...job, cpuProfile: 'hat-tactical-v1' });
  const p = { cohort: 'tactical-fixed', split: 'development', matchup: name, job, candidate };
  plan.push({
    name,
    deckName: deck.name,
    opponentName: opponent.name,
    deckHash: deckHash(job.deck),
    opponentHash: deckHash(job.opponent),
    seed: job.seed,
    games,
  });
  const [a, b] = await Promise.all([runBatch(dir, job, 90000), runBatch(dir, candidate, 90000)]);
  const paired = pairing(p, a, b);
  rows.push(...paired);
  console.error(name, JSON.stringify(compare(paired)));
}
const unchanged = signature === fingerprint(dir);
const completed = compare(rows);
const report = {
  schema: 1,
  profile: 'hat-tactical-v1',
  baseline: 'hat-v1',
  opponent: 'rogue-goat',
  engineVersion: checkEngine(dir).version,
  signature,
  unchanged,
  note: 'Fixed development coverage, excludes Maxx C in Main to avoid known adapted mobile ABI limitation. Not a promotion gate.',
  plan,
  summary: completed,
  rows: rows.map((r) => ({ ...r, baseline: compact(r.baseline), candidate: compact(r.candidate) })),
  durationMs: Date.now() - begin,
};
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify({ unchanged, summary: completed, durationMs: report.durationMs }, null, 2),
);
if (!unchanged) process.exitCode = 2;
