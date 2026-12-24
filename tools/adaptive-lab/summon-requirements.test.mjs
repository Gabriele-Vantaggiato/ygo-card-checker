import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  rank4Blueprint,
  directRank4Blueprint,
  rank4AstralHandAccess,
  rank4AstralAccess,
  modeledGoalAccess,
} from '../../src/app/core/duel-lab/deck-engine.ts';
import {
  summonRequirement,
  extractSummonRequirement,
} from '../../src/app/core/duel-lab/summon-requirements.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const scripts = json('effect-scripts/scripts.json').scripts;
test('Lua Xyz procedures distinguish generic, typed and unsupported material predicates', () => {
  for (const [id, count, level, race] of [
    [53244294, 3, 4, undefined],
    [84417082, 3, 4, undefined],
    [90726340, 2, 4, undefined],
    [18511599, 2, 6, 'Dinosaur'],
    [74294676, 2, 4, 'Dinosaur'],
  ]) {
    const expected = { kind: 'xyz', exact: true, count, level, ...(race ? { race } : {}) };
    assert.deepEqual(extractSummonRequirement(scripts[id].luaSource), expected);
    assert.deepEqual(summonRequirement(catalog.get(id)), expected);
  }
  assert.deepEqual(extractSummonRequirement('aux.AddXyzProcedure(c,s.filter,4,2)'), {
    kind: 'xyz',
    exact: false,
  });
  assert.deepEqual(extractSummonRequirement('Xyz.AddProcedure(c,nil,4,2,s.xyzfilter)'), {
    kind: 'xyz',
    exact: false,
  });
  assert.equal(extractSummonRequirement('-- aux.AddXyzProcedure(c,nil,4,2)'), null);
  assert.deepEqual(summonRequirement(catalog.get(44508094)), { kind: 'synchro', exact: false });
  assert.deepEqual(summonRequirement(catalog.get(54541900)), { kind: 'fusion', exact: false });
});
test('Solda and Atum cannot be reached through two generic Lv4 bodies; C5 can', () => {
  for (const [id, bridge, count] of [
    [18511599, 53244294, 3],
    [27337596, 84417082, 3],
    [69757518, 90726340, 2],
  ]) {
    const goal = catalog.get(id),
      bp = rank4Blueprint(goal, catalog);
    assert.ok(bp);
    assert.equal(bp.bridge.id, bridge);
    assert.equal(bp.materials, count);
    assert.deepEqual(deckErrors(bp.deck, catalog), []);
    assert.equal(
      rank4AstralHandAccess([45950291, 65367484, 28985331], bp.deck, catalog, goal),
      count === 2,
    );
    assert.equal(
      rank4AstralHandAccess([45950291, 65367484, 28985331, 7409792], bp.deck, catalog, goal),
      true,
    );
    assert.equal(
      rank4AstralHandAccess([45950291, 65367484, 65367484], bp.deck, catalog, goal),
      false,
    );
    assert.equal(rank4AstralHandAccess([45950291, 423585], bp.deck, catalog, goal), false);
    assert.equal(
      rank4AstralHandAccess([45950291, 65367484, 58996430], bp.deck, catalog, goal),
      false,
    );
    const rate = rank4AstralAccess(bp.deck, goal, catalog, 64, 5000, 6);
    assert.ok(rate > 0 && rate < 1);
    console.log(goal.name, 'bridge', bp.bridge.name, 'materials', count, 'modeled access', rate);
  }
});
test('direct Xyz blueprint never uses a rank-up for generic direct summon; typed bridge not filled with generic bodies', () => {
  const direct = catalog.get(53244294),
    bp = directRank4Blueprint(direct, catalog);
  assert.ok(bp);
  assert.equal(bp.materials, 3);
  assert.equal(bp.route, null);
  assert.equal(bp.deck.main.includes(45950291), false);
  assert.deepEqual(deckErrors(bp.deck, catalog), []);
  assert.equal(
    modeledGoalAccess(bp.deck, direct, catalog, 64, 1, 3, () => [65367484, 28985331, 98000000]),
    0,
  );
  assert.equal(
    modeledGoalAccess(bp.deck, direct, catalog, 64, 1, 3, () => [65367484, 28985331, 7409792]),
    1,
  );
  assert.equal(directRank4Blueprint(catalog.get(74294676), catalog), null);
  assert.equal(
    modeledGoalAccess(
      { ...bp.deck, extra: [74294676] },
      catalog.get(74294676),
      catalog,
      64,
      1,
      3,
      () => [65367484, 28985331, 7409792],
    ),
    0,
  );
  assert.equal(
    modeledGoalAccess({ ...bp.deck, extra: [44508094] }, catalog.get(44508094), catalog, 64, 1, 3),
    null,
  );
  const supported = [...catalog.values()].filter((c) => directRank4Blueprint(c, catalog)).length;
  console.log('Direct generic Rank 4 prototypes:', supported);
  assert.ok(supported > 30);
});
