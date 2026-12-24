import assert from 'node:assert/strict';
import { asset, read, gameInfo } from './common.mjs';
import { parseYdk, makePlan, compare, pairing, promotion, reviewDivergence } from './benchmark.mjs';
assert.deepEqual(parseYdk('#created by user\r\n#main\r\n123\n#extra\n456\n!side\n789\n'), {
  main: [123],
  extra: [456],
  side: [789],
});
assert.throws(() => parseYdk('#main\nabc'), /Invalid YDK/);
const plan = makePlan({ deck: read(asset('deck-roulette/hat.json')).decks });
assert.equal(plan.length, 20);
assert.equal(
  plan.reduce((n, p) => n + p.job.games, 0),
  200,
);
assert.equal(
  plan.filter((p) => p.split === 'holdout').reduce((n, p) => n + p.job.games, 0),
  100,
);
const dev = plan.filter((p) => p.split === 'development'),
  hold = plan.filter((p) => p.split === 'holdout');
assert(!dev.some((p) => hold.some((q) => p.job.seed === q.job.seed)));
assert(!dev.some((p) => hold.some((q) => p.opponentId === q.opponentId)));
assert(
  dev
    .filter((p) => p.cohort === 'existing-deck')
    .every((p) =>
      hold.filter((q) => q.cohort === 'existing-deck').every((q) => p.deckId !== q.deckId),
    ),
);
const p = plan[0],
  arr = Array.from({ length: p.job.games }, (_, i) => ({ ...gameInfo(p.job, i), result: 'win' }));
const reversed = [...arr].reverse();
assert.equal(
  pairing(p, arr, reversed).filter((r) => r.baseline.result === r.candidate.result).length,
  p.job.games,
);
assert.throws(() => pairing(p, [arr[0], arr[0]], arr), /Duplicate/);
const input = [
  { matchup: 'a', seed: 1, baseline: { result: 'win' }, candidate: { result: 'loss' } },
  { matchup: 'a', seed: 1, baseline: { result: 'draw' }, candidate: { result: 'win' } },
  { matchup: 'a', seed: 2, baseline: { result: 'failed' }, candidate: { result: 'win' } },
  { matchup: 'a', seed: 2, baseline: { result: 'win' }, candidate: { result: 'capped' } },
  { matchup: 'a', seed: 3, baseline: null, candidate: { result: 'win' } },
];
const report = compare(input);
assert.equal(report.pairedComplete, 2);
assert.equal(report.delta, -0.25);
assert.equal(report.baseline.failed, 1);
assert.equal(report.baseline.missing, 1);
assert.equal(report.candidate.capped, 1);
assert.equal(promotion(input, true).status, 'retain-experimental');
const sure = hold.flatMap((p) =>
  Array.from({ length: p.job.games }, (_, i) => ({
    ...p,
    ...gameInfo(p.job, i),
    baseline: { result: 'loss' },
    candidate: { result: 'win', cpuRules: { tested: { rule: 1 } } },
  })),
);
assert.equal(promotion(sure, true).status, 'eligible-for-human-review');
assert.equal(promotion(sure, false).status, 'retain-experimental');
const r = {
    result: 'win',
    decisionTranscriptHash: 'x',
    trace: { frames: [{ decision: 1, action: 'set' }] },
  },
  q = {
    result: 'loss',
    decisionTranscriptHash: 'y',
    trace: { frames: [{ decision: 1, action: 'activate' }] },
  };
assert.equal(reviewDivergence(r, q, { baseline: r, candidate: q }).verified, true);
assert.equal(reviewDivergence(q, r, { baseline: r, candidate: q }).verified, false);
console.log(
  'PASS 200 registered paired slots, disjoint holdout, keyed pairing, failure/cap separation, conservative promotion and replay hash verification',
);
