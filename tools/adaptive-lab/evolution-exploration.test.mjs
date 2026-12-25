import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-rules.ts';
import { resourceRoutePlans } from '../../src/app/core/duel-lab/resource-route-planner.ts';
import { evolutionResearch } from '../../src/app/core/duel-lab/evolution-exploration.ts';
import { applyLearningSwap, batchLearning } from '../../src/app/core/duel-lab/duel-learning.ts';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const profiles = new Map(
    Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, p]) => [+id, p]),
  ),
  refs = json('deck-roulette/hat.json').decks;
const goal = [...catalog.values()].find((c) => c.name === 'Desert Twister');
const routes = resourceRoutePlans(goal, catalog, profiles, refs);
const deck = routes.find((r) => r.referenceName.includes("Koa'ki")).deck;
const find = (name) => [...catalog.values()].find((c) => c.name === name).id;
const slow = [
  find('Core Compression'),
  find('Core Transport Unit'),
  find("Koa'ki Meiru Maximus"),
  find('Soul Charge'),
  find("Diamond Core of Koa'ki Meiru"),
];
const used = [
  find("Koa'ki Meiru Drago"),
  find("Koa'ki Meiru Urnight"),
  find("Koa'ki Meiru Crusader"),
];
const opp = refs.find((r) => r.id === 'formatlibrary-86929');
const observations = Array.from({ length: 60 }, (_, i) => ({
  seed: i,
  testedSeat: i % 2,
  result: i % 4 === 0 ? 'win' : 'loss',
  turns: 8,
  decisions: 80,
  lp: [100, 0],
  decisionTranscriptHash: 'a'.repeat(64),
  learning: {
    version: 1,
    opening: slow,
    seen: [...slow, ...used],
    leftHand: used,
    retained: slow,
    ownTurns: 4,
    emptyOwnTurns: 2,
    lostBoard: true,
    rebuilt: i % 2 === 0,
  },
}));
const rows = batchLearning(deck, opp, {
  status: 'complete',
  simulationSignature: 'b'.repeat(64),
  cpuProfile: 'rogue-goat',
  opponentCpuProfile: 'rogue-goat',
  results: observations,
});
test('whole legal catalog is scanned, varied new hypotheses are legal, and the focus is preserved', () => {
  const before = JSON.stringify(deck),
    protectedIds = new Set([goal.id, find("Diamond Core of Koa'ki Meiru")]);
  const r = evolutionResearch(rows, deck, catalog, profiles, protectedIds, [], null, goal);
  assert.equal(r.searchedMain + r.searchedExtra, catalog.size);
  assert.ok(r.candidateCount > 20);
  assert.ok(r.swaps.length >= 4);
  assert.ok(r.swaps.some((s) => s.zone === 'extra'));
  assert.ok(r.swaps.some((s) => !deck.main.includes(s.add) && s.zone !== 'extra'));
  assert.ok(new Set(r.swaps.map((s) => s.axis)).size >= 3);
  for (const s of r.swaps) {
    assert.ok(!protectedIds.has(s.cut));
    const d = applyLearningSwap(deck, s, catalog);
    assert.ok(d);
    assert.deepEqual(deckErrors(d, catalog), []);
    assert.ok(d.main.includes(goal.id));
  }
  assert.equal(JSON.stringify(deck), before);
  const rejected = r.swaps[0];
  const next = evolutionResearch(
    rows,
    deck,
    catalog,
    profiles,
    protectedIds,
    [],
    null,
    goal,
    (s) => s.cut === rejected.cut && s.add === rejected.add,
  );
  assert.ok(!next.swaps.some((s) => s.cut === rejected.cut && s.add === rejected.add));
  assert.ok(next.swaps.length);
  console.log('scan', r.searchedMain, r.searchedExtra, 'structural hypotheses', r.candidateCount);
});
test('a free extra slot can receive a new material-compatible card without modifying the main deck', () => {
  const empty = { ...deck, extra: [] };
  const r = evolutionResearch(rows, empty, catalog, profiles, new Set([goal.id]), [], null, goal);
  const s = r.swaps.find((s) => s.zone === 'extra');
  assert.ok(s);
  assert.equal(s.cut, 0);
  const d = applyLearningSwap(empty, s, catalog);
  assert.deepEqual(d.main, empty.main);
  assert.equal(d.extra.length, 1);
  assert.deepEqual(deckErrors(d, catalog), []);
});
