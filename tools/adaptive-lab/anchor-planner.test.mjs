import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import fs from 'node:fs';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-rules.ts';
import {
  planAnchor,
  darkMagicianDirectOpening,
} from '../../src/app/core/duel-lab/anchor-planner.ts';
import { sampleOpening } from '../../src/app/core/duel-lab/opening-sampler.ts';
import { validateJob, defaultEngine, summarize } from '../rogue-duel/common.mjs';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const c = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const profiles = new Map(
    Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, p]) => [Number(id), p]),
  ),
  refs = json('deck-roulette/hat.json').decks;
const before = JSON.stringify(refs),
  goal = c.get(46986414),
  dm = planAnchor(goal, c, profiles, refs);
assert.equal(dm.kind, 'evidence');
assert.equal(dm.deck.main.length, 40);
assert.equal(dm.deck.main.filter((id) => id === goal.id).length, 3);
assert.ok(dm.deck.extra.includes(98502113));
assert.ok(dm.deck.extra.includes(75380687));
assert.deepEqual(deckErrors(dm.deck, c), []);
assert.equal(
  darkMagicianDirectOpening([99789342, 46986414, 46986414, 46986414], dm.deck),
  false,
  'Curtain requires a real copy in Deck',
);
assert.equal(darkMagicianDirectOpening([10667321, 79816536], dm.deck), true);
assert.equal(
  darkMagicianDirectOpening([89312388], dm.deck),
  false,
  'Prisma not actual Dark Magician summon',
);
assert.equal(darkMagicianDirectOpening([10667321], dm.deck), false);
const rate =
  Array.from({ length: 5000 }, (_, i) =>
    darkMagicianDirectOpening(sampleOpening(dm.deck.main, 64, i, 6), dm.deck),
  ).filter(Boolean).length / 5000;
assert.equal(rate, 0.4544);
console.log('Dark Magician direct modeled T1 (not win rate)', rate);
const t = Date.now(),
  counts = { specialized: 0, reference: 0, evidence: 0, exploratory: 0, unsupported: 0 },
  unsupported = [],
  unsupportedByType = {};
for (const goal of c.values()) {
  const p = planAnchor(goal, c, profiles, refs);
  counts[p.kind]++;
  if (!p.deck) {
    assert.equal(p.kind, 'unsupported');
    assert.ok(p.notes.length);
    unsupported.push(goal.name);
    unsupportedByType[goal.type] = (unsupportedByType[goal.type] ?? 0) + 1;
    continue;
  }
  assert.notEqual(p.kind, 'unsupported');
  assert.deepEqual(deckErrors(p.deck, c), [], goal.name);
  assert.ok(p.deck[goal.isExtraDeck ? 'extra' : 'main'].includes(goal.id), goal.name);
  assert.ok(
    p.markers.every((id) => p.deck.main.includes(id)),
    goal.name,
  );
  assert.ok(p.notes.length);
  if (p.kind === 'reference')
    assert.ok(
      refs.some(
        (r) =>
          JSON.stringify([r.main, r.extra, r.side]) ===
          JSON.stringify([p.deck.main, p.deck.extra, p.deck.side]),
      ),
      goal.name,
    );
  if (goal.id % 73 === 0) {
    const second = planAnchor(goal, c, profiles, refs);
    assert.deepEqual(p, second, goal.name);
  }
}
assert.equal(JSON.stringify(refs), before, 'reference data immutable');
assert.equal(
  Object.values(counts).reduce((a, b) => a + b, 0),
  c.size,
);
assert.equal(planAnchor(c.get(69757518), c, profiles, refs).kind, 'specialized');
assert.equal(planAnchor({ ...goal, id: 1 }, c, profiles, refs).kind, 'unsupported');
console.log(
  'Anchor coverage',
  counts,
  'elapsed ms',
  Date.now() - t,
  'unsupported by type',
  unsupportedByType,
  'unsupported sample',
  unsupported.slice(0, 20),
);
if (process.argv.includes('--real')) {
  const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
    opponent = refs.find((d) => d.id === 'formatlibrary-86929');
  async function execute(job) {
    return new Promise((resolve, reject) => {
      const results = [],
        w = new Worker(new URL('../rogue-duel/worker.mjs', import.meta.url), {
          workerData: { dir, job },
        }),
        timer = setTimeout(() => {
          w.terminate();
          reject(Error('timeout'));
        }, 65000);
      w.on('message', (m) => {
        if (m.result) results.push(m.result);
        if (m.fatal || m.done) {
          clearTimeout(timer);
          w.terminate();
          m.fatal ? reject(Error(m.fatal)) : resolve(summarize(job, results));
        }
      });
      w.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
    });
  }
  const common = {
    deck: dm.deck,
    opponent,
    goalId: goal.id,
    seed: 64,
    cpuProfile: 'rogue-goat',
    goalPolicy: false,
    maxTurns: 40,
    maxDecisions: 3000,
  };
  const batch = await execute(validateJob({ ...common, games: 4 }));
  console.log(
    'Real EDOPro batch',
    JSON.stringify({
      opponent: opponent.name,
      played: batch.played,
      wins: batch.wins,
      losses: batch.losses,
      draws: batch.draws,
      capped: batch.capped,
      failed: batch.failed,
      goalReached: batch.goalReached,
      rows: batch.results.map((r) => ({
        result: r.result,
        goal: r.goalReached,
        goalTurn: r.goalTurn,
        turn: r.turns,
        error: r.error,
      })),
    }),
  );
  assert.ok(batch.played > 0);
  assert.equal(batch.failed, 0);
  const opening = [99789342, 79816536, 89312388, 1784686, 82382815, 63391643],
    fixed = await execute(
      validateJob({ ...common, training: { seat: 0, opening }, goalPolicy: true }),
    );
  const r = fixed.results[0];
  console.log(
    'Real EDOPro fixed',
    JSON.stringify({
      openingMatch: r.openingMatch,
      result: r.result,
      goal: r.goalReached,
      goalTurn: r.goalTurn,
      winRate: fixed.winRate,
      error: r.error,
    }),
  );
  assert.equal(r.openingMatch, true);
  assert.notEqual(r.result, 'failed');
  assert.equal(fixed.winRate, null);
}
