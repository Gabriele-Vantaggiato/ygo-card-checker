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
const job = validateJob({ deck, opponent, games: 4, seed: 42 });
assert.deepEqual(gameInfo(job, 0), { seed: 42, testedSeat: 0 });
assert.deepEqual(gameInfo(job, 1), { seed: 42, testedSeat: 1 });
assert.throws(() => validateJob({ ...job, seed: -1 }), /seed/);
assert.throws(
  () => validateJob({ ...job, deck: { ...deck, main: [...deck.main.slice(1), 10000] } }),
  /HAT roster/,
);
assert.throws(() => validateJob({ ...job, deck: { ...deck, main: deck.main.slice(1) } }), /size/);
assert.throws(
  () => validateJob({ ...job, deck: { ...deck, extra: [deck.main[0]] } }),
  /wrong deck zone/,
);
assert.equal(summarize(job, [{ result: 'failed' }]).winRate, null);
console.log('PASS historical validation, limits, seed pairing and null rate on failure');
if (process.argv.includes('--real')) {
  const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine();
  checkEngine(dir);
  function batch() {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
          workerData: { dir, job },
        }),
        results = [];
      const t = setTimeout(() => {
        worker.terminate();
        reject(new Error('Real batch timed out'));
      }, 30000);
      worker.on('message', (m) => {
        if (m.result) results.push(m.result);
        if (m.fatal) {
          clearTimeout(t);
          worker.terminate();
          reject(new Error(m.fatal));
        }
        if (m.done) {
          clearTimeout(t);
          worker.terminate();
          resolve(summarize(job, results));
        }
      });
      worker.on('error', (e) => {
        clearTimeout(t);
        reject(e);
      });
    });
  }
  const a = await batch(),
    b = await batch();
  assert.deepEqual(a, b);
  assert.equal(a.results.length, 4);
  assert.ok(a.played >= 1, 'Expected at least one actual completed duel');
  assert.ok(
    a.results.every((r) => r.opening?.[0] === 6 && r.opening?.[1] === 5),
    'Expected MR2 6/5 hands',
  );
  console.log(
    'PASS repeated deterministic EDOPro/WASM full-duel execution',
    JSON.stringify({
      wins: a.wins,
      losses: a.losses,
      draws: a.draws,
      capped: a.capped,
      failed: a.failed,
      averageTurns: a.averageTurns,
    }),
  );
}
