import { readFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-engine.ts';
import {
  bujinBlueprint,
  bujinCompact,
  bujinMetrics,
} from '../../src/app/core/duel-lab/bujin-blueprint.ts';
import { validateJob, summarize, checkEngine, defaultEngine } from '../rogue-duel/common.mjs';
import assert from 'node:assert/strict';
const j = (p) => JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const cat = buildHatCatalog(
  j('deck-builder/catalog.json'),
  j('card-knowledge/roster.json').roster,
  j('banlists/hat-2014-04.json'),
  j('card-knowledge/format-legality.json'),
);
const prototype = bujinBlueprint(cat.get(32339440), cat),
  compact = bujinCompact(prototype, cat),
  refs = j('deck-roulette/hat.json').decks;
assert.ok(prototype && compact);
assert.deepEqual(deckErrors(prototype, cat), []);
assert.deepEqual(deckErrors(compact, cat), []);
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine();
checkEngine(dir);
function batch(job) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('../rogue-duel/worker.mjs', import.meta.url), {
        workerData: { dir, job },
      }),
      results = [];
    const timer = setTimeout(() => {
      w.terminate();
      reject(Error('timeout'));
    }, 90000);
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
const stats = (r) => ({
  wins: r.wins,
  losses: r.losses,
  draws: r.draws,
  failed: r.failed,
  capped: r.capped,
  goalReached: r.goalReached,
  averageTurns: r.averageTurns,
  errors: r.results.filter((x) => x.result === 'failed').map((x) => x.error),
});
for (const opponent of [
  refs.find((x) => x.id === 'formatlibrary-81727'),
  refs.find((x) => x.id === 'formatlibrary-83776'),
]) {
  const a = await batch(
    validateJob({
      deck: prototype,
      opponent,
      games: 4,
      seed: 64,
      goalId: 32339440,
      cpuProfile: 'rogue-goat',
    }),
  );
  const b = await batch(
    validateJob({
      deck: compact,
      opponent,
      games: 4,
      seed: 64,
      goalId: 32339440,
      cpuProfile: 'rogue-goat',
    }),
  );
  console.log(JSON.stringify({ opponent: opponent.name, cycle: stats(a), compact: stats(b) }));
}
console.log(
  JSON.stringify({
    cycle: bujinMetrics(prototype, cat, 64, 5000),
    compact: bujinMetrics(compact, cat, 64, 5000),
  }),
);
