import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  extractLuaEffects,
  effectLinks,
  studyProtocol,
  validOpening,
} from '../../src/app/core/duel-lab/effect-graph.ts';
import {
  buildHatCatalog,
  rank4Blueprint,
  deckErrors,
} from '../../src/app/core/duel-lab/deck-engine.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const cat = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
  json('formats.json').find((x) => x.id === 'hat').cardPoolEndDate,
);
const graph = json('effect-scripts/hat-effect-graph.json');
const profiles = new Map(
  Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, v]) => [+id, v]),
);
test('real registered callbacks distinguish discard cost from effect and old reason mask', () => {
  const links = effectLinks(cat.get(34230233), graph, cat);
  assert.ok(links.some((x) => x.id === 94283662 && x.relation === 'effect-discard' && !x.excluded));
  assert.ok(links.some((x) => x.id === 74117290 && x.relation === 'effect-discard' && !x.excluded));
  assert.ok(links.some((x) => x.id === 14536035 && x.relation === 'cost-discard' && x.excluded));
  assert.ok(!links.some((x) => x.id === 14536035 && x.relation === 'effect-discard'));
  assert.ok(graph.cards[34230233].effects.some((e) => e.condition?.requiresDiscardEffect));
});
test('Astral activation and GY recovery are separate callbacks', () => {
  const e = graph.cards[45950291].effects;
  assert.equal(e.length, 2);
  assert.ok(
    e[0].operation.calls.includes('SpecialSummon') && e[0].target.zones.includes('LOCATION_MZONE'),
  );
  assert.ok(
    e[1].event.includes('EVENT_PREDRAW') &&
      e[1].range.includes('LOCATION_GRAVE') &&
      e[1].operation.calls.includes('SendtoHand'),
  );
  assert.ok(e[1].cost);
});
test('snapshot covers only HAT IDs, no executable text, excludes pseudo scripts', () => {
  assert.ok(graph.indexed > 4000 && graph.indexed <= graph.pool);
  assert.ok(Object.keys(graph.cards).every((id) => cat.has(+id)));
  assert.ok(!JSON.stringify(graph).includes('luaSource'));
  assert.equal(extractLuaEffects(1, 'function on_activate(card) draw(1) end'), null);
});
test('protocol weakness metrics repeat exactly and partition openings', () => {
  const deck = rank4Blueprint(cat.get(69757518), cat).deck;
  assert.deepEqual(deckErrors(deck, cat), []);
  const marks = new Set([65367484, 25259669, 18063928, 94656263, 45950291]);
  const a = studyProtocol(deck, cat, profiles, marks, 64, 1000),
    b = studyProtocol(deck, cat, profiles, marks, 64, 1000);
  assert.deepEqual(a, b);
  assert.ok(Math.abs(a.noStarter + a.uniqueStarter + a.multipleStarters - 1) < 1e-10);
  assert.ok(a.exampleWeak.every((h) => validOpening(deck, h, 6)));
  assert.equal(
    validOpening(deck, [45950291, 45950291, 45950291, 45950291, 45950291, 45950291], 6),
    false,
  );
  assert.equal(studyProtocol(deck, cat, profiles, new Set(), 64, 1000), null);
});
