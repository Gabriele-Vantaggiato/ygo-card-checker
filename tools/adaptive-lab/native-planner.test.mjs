import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  modeledGoalAccess,
} from '../../src/app/core/duel-lab/deck-engine.ts';
import {
  nativeRecipe,
  extractNativeRecipe,
  matchFusion,
  matchSynchro,
} from '../../src/app/core/duel-lab/native-recipes.ts';
import {
  nativeBlueprint,
  nativeHandAccess,
  nativeMarkers,
} from '../../src/app/core/duel-lab/native-planner.ts';
import { blueprintForGoal } from '../../src/app/core/duel-lab/protocol-analysis.ts';
import { asset, read, validateJob, defaultEngine, summarize } from '../rogue-duel/common.mjs';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const c = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const cases = [
  [40854197, [24094653, 79979666, 37195861, 14087893, 53129443, 97077563]],
  [74157028, [24094653, 70095154, 23893227, 14087893, 53129443, 97077563]],
  [33198837, [67723438, 36643046, 14087893, 53129443, 97077563, 54447022]],
  [76774528, [19139516, 65367484, 14087893, 53129443, 97077563, 54447022]],
  [73580471, [67723438, 25259669, 14087893, 53129443, 97077563, 54447022]],
];
assert.equal(extractNativeRecipe('aux.AddSynchroProcedure(c,s.filter,aux.NonTuner(nil),1)'), null);
assert.equal(
  extractNativeRecipe('aux.AddSynchroProcedure(c,nil,aux.NonTuner(nil),1,1,s.custom)'),
  null,
);
assert.equal(
  extractNativeRecipe(
    'aux.AddFusionProcFun2(c,s.custom,aux.FilterBoolFunction(Card.IsFusionAttribute,ATTRIBUTE_WATER),true)',
  ),
  null,
);
const zero = nativeRecipe(c.get(40854197)),
  twin = nativeRecipe(c.get(74157028)),
  beast = nativeRecipe(c.get(33198837));
assert.equal(
  matchFusion(zero.slots, [c.get(79979666)]),
  null,
  'One HERO/WATER cannot occupy 2 slots',
);
assert.deepEqual(matchFusion(zero.slots, [c.get(79979666), c.get(79979666)]), [0, 1]);
assert.equal(matchFusion(twin.slots, [c.get(70095154)]), null);
assert.deepEqual(matchFusion(twin.slots, [c.get(70095154), c.get(70095154)]), [0, 1]);
assert.equal(
  matchSynchro(beast, 5, [c.get(59575539), c.get(98358303)]),
  null,
  'DARK Tuner rejected',
);
assert.equal(
  matchSynchro(beast, 5, [c.get(21454943), c.get(52430902)]),
  null,
  'two Tuners rejected',
);
assert.equal(
  matchSynchro(beast, 5, [c.get(21454943), c.get(25259669)]),
  null,
  'wrong level sum rejected',
);
assert.deepEqual(matchSynchro(beast, 5, [c.get(21454943), c.get(36643046)]), [0, 1]);
for (const [id, hand] of cases) {
  const g = c.get(id),
    bp = nativeBlueprint(g, c);
  assert.ok(bp, g.name);
  assert.equal(bp.deck.main.length, 40);
  assert.deepEqual(deckErrors(bp.deck, c), []);
  assert.deepEqual(blueprintForGoal(g, c), bp.deck);
  assert.ok(nativeMarkers(bp.deck).length);
  assert.equal(nativeHandAccess(hand, bp.deck, g, c), true);
  assert.equal(nativeHandAccess([hand[0]], bp.deck, g, c), false);
  const rate = modeledGoalAccess(bp.deck, g, c, 64, 5000, 6);
  assert.ok(rate > 0 && rate < 1);
  console.log('Opening model', g.name, rate);
}
assert.equal(
  nativeHandAccess(
    [79109599, 79979666],
    nativeBlueprint(c.get(40854197), c).deck,
    c.get(40854197),
    c,
  ),
  false,
  'King cannot search Poly and count as WATER after discard',
);
assert.equal(
  nativeHandAccess(
    [24094653, 23893227, 59281922],
    nativeBlueprint(c.get(74157028), c).deck,
    c.get(74157028),
    c,
  ),
  false,
  'Only one Normal Summon can acquire Cyber Dragon name',
);
assert.equal(
  nativeHandAccess(
    [24094653, 70095154],
    nativeBlueprint(c.get(74157028), c).deck,
    c.get(74157028),
    c,
  ),
  false,
);
console.log(
  'PASS recipes, physical copies, level sum, predicates, generation and shared Intent entry',
);
if (process.argv.includes('--real')) {
  const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
    opponent = read(asset('deck-roulette/hat.json')).decks.find(
      (d) => d.id === 'formatlibrary-86929',
    );
  async function execute(job) {
    return new Promise((resolve, reject) => {
      const results = [],
        w = new Worker(new URL('../rogue-duel/worker.mjs', import.meta.url), {
          workerData: { dir, job },
        }),
        timer = setTimeout(() => {
          w.terminate();
          reject(Error('timeout'));
        }, 50000);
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
  let observed = 0;
  for (const [id, hand] of cases) {
    const goal = c.get(id),
      deck = nativeBlueprint(goal, c).deck,
      job = validateJob({
        deck,
        opponent,
        goalId: id,
        seed: 64,
        training: { seat: 0, opening: hand },
        cpuProfile: 'rogue-goat',
        goalPolicy: true,
        maxTurns: 16,
        maxDecisions: 2000,
      });
    const out = await execute(job),
      r = out.results[0];
    console.log(
      'EDOPro',
      goal.name,
      JSON.stringify({
        result: r.result,
        openingMatch: r.openingMatch,
        goalReached: r.goalReached,
        goalTurn: r.goalTurn,
        turns: r.turns,
        decisions: r.decisions,
        error: r.error,
      }),
    );
    assert.equal(r.openingMatch, true);
    assert.notEqual(r.result, 'failed');
    assert.equal(out.winRate, null);
    if (r.goalReached) observed++;
  }
  assert.ok(observed >= 2, 'at least two genuinely observed native goal summons');
  console.log('PASS real fixed hands; observed goals', observed, 'of', cases.length);
}
