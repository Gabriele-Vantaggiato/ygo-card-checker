// Focused pilot: deliberately insufficient for promotion. Synthetic deck fixtures only.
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
  baseline = 'hat-v1',
  signature = fingerprint(dir),
  ds = read(asset('deck-roulette/hat.json')).decks;
const results = [],
  planned = [];
const begin = Date.now();
for (const [profile, deck] of Object.entries(strategyDecks)) {
  for (const [index, id] of ['formatlibrary-86929', 'formatlibrary-81727'].entries()) {
    const opponent = ds.find((x) => x.id === id),
      job = validateJob({
        deck,
        opponent,
        games: 4,
        seed: 64 + index * 109,
        cpuProfile: baseline,
        opponentCpuProfile: 'rogue-goat',
        goalId: profile === 'hat-astral-v1' ? 69757518 : null,
      });
    const candidate = validateJob({ ...job, cpuProfile: profile });
    const match = {
      cohort: 'synthetic-strategy',
      split: 'development',
      matchup: profile + ' vs ' + id,
      job,
      candidate,
    };
    planned.push({
      profile,
      opponentId: id,
      deckHash: deckHash(job.deck),
      opponentHash: deckHash(job.opponent),
      seed: job.seed,
      games: job.games,
    });
    const [a, b] = await Promise.all([runBatch(dir, job, 45000), runBatch(dir, candidate, 45000)]);
    const rows = pairing(match, a, b);
    results.push(...rows);
    console.error(match.matchup, JSON.stringify(compare(rows)));
  }
}
const unchanged = signature === fingerprint(dir);
const reports = Object.fromEntries(
  Object.keys(strategyDecks).map((p) => {
    const rows = results.filter((r) => r.matchup.startsWith(p + ' ')),
      valid = rows.filter(
        (r) =>
          ['win', 'loss', 'draw'].includes(r.baseline?.result) &&
          ['win', 'loss', 'draw'].includes(r.candidate?.result),
      );
    return [
      p,
      {
        ...compare(rows),
        goalReached:
          p === 'hat-astral-v1'
            ? {
                baseline: valid.filter((r) => r.baseline.goalReached).length,
                candidate: valid.filter((r) => r.candidate.goalReached).length,
                paired: valid.length,
              }
            : null,
      },
    ];
  }),
);
const report = {
  schema: 1,
  engineVersion: checkEngine(dir).version,
  signature,
  unchanged,
  baseline,
  status: 'development pilot; retain-experimental',
  planned,
  results: results.map((r) => ({
    ...r,
    baseline: compact(r.baseline),
    candidate: compact(r.candidate),
  })),
  reports,
  durationMs: Date.now() - begin,
};
if (out) fs.writeFileSync(out + '.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({ unchanged, reports, durationMs: report.durationMs }, null, 2));
if (!unchanged) process.exitCode = 2;
