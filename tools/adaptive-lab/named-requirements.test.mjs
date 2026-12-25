import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildHatCatalog, deckErrors, editDeck } from '../../src/app/core/duel-lab/deck-rules.ts';
import { cyclicPlan } from '../../src/app/core/duel-lab/cycle-construction.ts';
import { namedGoalInventory } from '../../src/app/core/duel-lab/resource-route-planner.ts';
import { SUMMON_ROUTE_FACTS as F } from '../../src/app/core/duel-lab/summon-route-facts.generated.ts';
import { PERMANENT_NAMES } from '../../src/app/core/duel-lab/permanent-names.generated.ts';
import { validateJob } from '../rogue-duel/common.mjs';
const j = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const c = buildHatCatalog(
  j('deck-builder/catalog.json'),
  j('card-knowledge/roster.json').roster,
  j('banlists/hat-2014-04.json'),
  j('card-knowledge/format-legality.json'),
);
const p = new Map(
    Object.entries(j('card-knowledge/semantic.json').profiles).map(([id, p]) => [+id, p]),
  ),
  refs = j('deck-roulette/hat.json').decks;
const neo = c.get(10485110),
  levia = 37721209,
  umi = 22702055,
  ocean = 295517,
  lemuria = 34103656,
  temple = 43889633;
test('exact named material and on-field payoff are different; Umi generator cannot omit Daedalus', () => {
  assert.deepEqual(F[neo.id].namedTribute, { count: 1, name: 'Levia-Dragon - Daedalus' });
  assert.equal(F[neo.id].namedFieldCost, 'Umi');
  assert.equal(F[temple].fieldAlias, 'Umi');
  assert.equal(F[25833572]?.namedTribute, undefined, 'must not truncate multiple named tributes');
  const x = cyclicPlan(neo, c, p, refs);
  for (const d of [x.reference.deck, ...x.variants.map((v) => v.deck)]) {
    assert.ok(d.main.includes(levia));
    assert.ok(d.main.some((id) => [umi, ocean, lemuria, temple].includes(id)));
    assert.ok(namedGoalInventory(neo, d, c));
    assert.deepEqual(deckErrors(d, c), []);
    const noTribute = { ...d, main: d.main.filter((id) => id !== levia) };
    assert.equal(namedGoalInventory(neo, noTribute, c), false);
  }
});
test('Alias copy caps apply to Main, Extra and Side in UI and bridge, field-only Umi excluded', () => {
  const x = cyclicPlan(c.get(lemuria), c, p, refs).reference.deck;
  assert.equal(x.main.filter((id) => id === ocean).length, 2);
  assert.equal(x.main.filter((id) => id === lemuria).length, 1);
  assert.equal(x.extra.length, 15);
  assert.deepEqual(PERMANENT_NAMES, j('card-knowledge/hat-permanent-names.json'));
  assert.deepEqual(deckErrors(x, c), []);
  assert.equal(editDeck(x, 'side', umi, null, c), null);
  assert.ok(editDeck(x, 'side', temple, null, c));
  const illegal = { ...x, side: [...x.side, umi] };
  assert.ok(deckErrors(illegal, c).some((e) => e.startsWith('limit:')));
  assert.throws(() => validateJob({ deck: illegal, opponent: x }), /copy limit/);
  assert.doesNotThrow(() => validateJob({ deck: x, opponent: x }));
  const harpie = { ...x, side: [27927359, 54415063, 80316585, 91932350] };
  assert.ok(deckErrors(harpie, c).some((e) => e.startsWith('limit:')));
});
