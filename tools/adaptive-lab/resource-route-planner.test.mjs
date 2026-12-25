import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-rules.ts';
import {
  resourceRoutePlans,
  conflictsWithSummon,
} from '../../src/app/core/duel-lab/resource-route-planner.ts';
import { cyclicPlan } from '../../src/app/core/duel-lab/cycle-construction.ts';
import { SUMMON_ROUTE_FACTS as F } from '../../src/app/core/duel-lab/summon-route-facts.generated.ts';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const c = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const profiles = new Map(
    Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, p]) => [+id, p]),
  ),
  refs = json('deck-roulette/hat.json').decks;
const card = (name) => [...c.values()].find((c) => c.name === name);
const f = (name) => F[card(name).id];
const simorgh = card('Dark Simorgh');
assert.deepEqual(
  f('Dark Simorgh').self.map((r) => [r.origin, r.from, r.action, r.costs]),
  [
    [
      'hand',
      'grave',
      'banish',
      [
        { attribute: 'DARK', count: 1 },
        { attribute: 'WIND', count: 1 },
      ],
    ],
    [
      'grave',
      'hand',
      'banish',
      [
        { attribute: 'DARK', count: 1 },
        { attribute: 'WIND', count: 1 },
      ],
    ],
  ],
);
assert.equal(f('Lightpulsar Dragon').self[1].action, 'send');
assert.equal(f('Desert Twister').self[0].costs[0].count, 2);
assert.equal(f('Dark Armed Dragon').graveCount.exact, true);
assert.equal(f('Dark Armed Dragon').exclusiveSummon, true);
assert.equal(f('Judgment Dragon').graveCount.distinct, true);
assert.equal(f('Archlord Kristya').graveCount.race, 'fairy');
assert.equal(f('Foolish Burial').deckSend, true);
assert.equal(f('Armageddon Knight').deckSend, true);
assert.equal(f('Next to be Lost')?.deckSend, undefined);
assert.equal(conflictsWithSummon(card('Barrier Statue of the Stormwinds'), simorgh), true);
assert.equal(conflictsWithSummon(card("Koa'ki Meiru Drago"), simorgh), true);
const before = JSON.stringify(refs);
const r = resourceRoutePlans(simorgh, c, profiles, refs);
assert.equal(r.length, 3);
assert.equal(new Set(r.map((x) => x.referenceName)).size, 3);
const x = cyclicPlan(simorgh, c, profiles, refs);
assert.deepEqual(x.reference.deck, r[0].deck);
assert.equal(x.recommendation, null);
assert.equal(x.variants.length, 2);
assert.ok(x.baseline.connections.some((e) => e.kind === 'alternate-summon'));
assert.ok(x.baseline.connections.some((e) => e.kind === 'effect-lock'));
assert.ok(r[0].deck.main.includes(card('Ninja Grandmaster Hanzo').id));
assert.ok(r[0].deck.main.includes(card('Anti-Spell Fragrance').id));
assert.ok(!r[0].deck.main.includes(card('Swap Frog').id));
assert.ok(!r[1].deck.main.includes(card('Anti-Spell Fragrance').id));
for (const goal of [
  simorgh,
  card('Black Luster Soldier - Envoy of the Beginning'),
  card('Lightpulsar Dragon'),
  card('Dark Armed Dragon'),
  card('Judgment Dragon'),
  card('Archlord Kristya'),
  card('Desert Twister'),
  card('Sephylon, the Ultimate Timelord'),
]) {
  const plans = resourceRoutePlans(goal, c, profiles, refs);
  assert.ok(plans.length, goal.name);
  for (const p of plans) {
    assert.deepEqual(deckErrors(p.deck, c), [], goal.name);
    assert.ok(p.deck.main.includes(goal.id));
    assert.ok(!p.deck.main.some((id) => conflictsWithSummon(c.get(id), goal)));
    assert.ok(p.markers.every((id) => p.deck.main.includes(id)));
  }
  console.log(goal.name, plans.length, 'legal resource plans');
}
assert.equal(JSON.stringify(refs), before);
