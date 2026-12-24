import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import {
  asset,
  read,
  validateJob,
  gameInfo,
  summarize,
  defaultEngine,
  checkEngine,
} from './common.mjs';
const decks = read(asset('deck-roulette/hat.json')).decks;
const deck = decks.find((d) => d.id === 'formatlibrary-86929'),
  opponent = decks.find((d) => d.id === 'formatlibrary-81727');
const bag = (a) => [...a].sort((a, b) => a - b);
const hand = deck.main.slice(0, 6),
  base = { deck, opponent, seed: 64 };
assert.throws(
  () => validateJob({ ...base, training: { seat: 0, opening: hand.slice(0, 5) } }),
  /seat 0/,
);
assert.throws(() => validateJob({ ...base, training: { seat: 1, opening: hand } }), /seat 1/);
assert.throws(
  () => validateJob({ ...base, training: { seat: 0, opening: Array(6).fill(hand[0]) } }),
  /copies/,
);
assert.throws(
  () => validateJob({ ...base, games: 2, training: { seat: 0, opening: hand } }),
  /one duel/,
);
const job = validateJob({ ...base, training: { seat: 0, opening: hand }, cpuProfile: 'hat-v1' });
assert.equal(job.games, 1);
assert.equal(summarize(job, [{ result: 'win', turns: 5 }]).winRate, null);
assert.equal(summarize(job, [{ result: 'win', turns: 5 }]).scoreRate, null);
console.log('PASS scenario validation, copy limits, isolated rate');
if (process.argv.includes('--real')) {
  const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine();
  const spec = checkEngine(dir);
  function execute(job) {
    return new Promise((resolve, reject) => {
      const w = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { dir, job } }),
        results = [];
      const timer = setTimeout(() => {
        w.terminate();
        reject(Error('timeout'));
      }, 40000);
      w.on('message', (m) => {
        if (m.result) results.push(m.result);
        if (m.fatal) {
          clearTimeout(timer);
          w.terminate();
          reject(Error(m.fatal));
        }
        if (m.done) {
          clearTimeout(timer);
          w.terminate();
          resolve(summarize(job, results));
        }
      });
      w.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
    });
  }
  for (const seat of [0, 1]) {
    const expected = deck.main.slice(0, seat === 0 ? 6 : 5);
    const job = validateJob({
      ...base,
      training: { seat, opening: expected },
      cpuProfile: 'hat-v1',
    });
    assert.equal(gameInfo(job, 0).testedSeat, seat);
    const a = await execute(job),
      b = await execute(job);
    console.log(
      JSON.stringify({
        version: spec.version,
        seat,
        expected,
        observed: a.results[0].openingIds,
        match: a.results[0].openingMatch,
        result: a.results[0].result,
        error: a.results[0].error,
        winRate: a.winRate,
        cpuInterventions: a.cpuInterventions,
      }),
    );
    assert.deepEqual(a, b);
    assert.equal(a.training, true);
    assert.ok(a.results[0].openingMatch, 'Actual opening observed');
    assert.deepEqual(bag(a.results[0].openingIds), bag(expected));
    assert.equal(a.winRate, null);
    assert.notEqual(a.results[0].result, 'failed');
  }
  console.log('PASS exact observed MR2 training opening on both seats, repeated deterministically');
}
