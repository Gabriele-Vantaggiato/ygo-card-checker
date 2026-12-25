import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  editDeck,
  rank4Blueprint,
  recommend,
  atLeastOne,
} from '../../src/app/core/duel-lab/deck-engine.ts';
import { bujinBlueprint, BUJIN_MARKERS } from '../../src/app/core/duel-lab/bujin-blueprint.ts';
import { HIGH_HAND_FRICTION } from '../../src/app/core/duel-lab/deck-fit-friction.generated.ts';
import { fitLinks, reviewDeckFit } from '../../src/app/core/duel-lab/deck-fit-helper.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const profiles = new Map(
  Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, p]) => [+id, p]),
);
const corpus = json('deck-roulette/hat.json').decks.filter((d) => !deckErrors(d, catalog).length);
const card = (name) => {
  const found = [...catalog.values()].find((c) => c.name === name);
  assert.ok(found, name);
  return found;
};
const bujin = card('Bujin Yamato');
const c5 = card('Number C5: Chaos Chimera Dragon');
const bujinDeck = bujinBlueprint(bujin, catalog);
const c5Deck = rank4Blueprint(c5, catalog).deck;
function review(deck, goal, markers) {
  const candidates = recommend(deck, goal.id, catalog, profiles, corpus, 'main', true, 48);
  return reviewDeckFit(deck, candidates, catalog, profiles, {
    markers: new Set(markers),
    anchor: goal.id,
    goal,
    seed: 64,
    handSize: 6,
  });
}
test('Deck Helper differentiates discard effects from discard costs and hand send', () => {
  const grapha = card('Grapha, Dragon Lord of Dark World');
  const broww = card('Broww, Huntsman of Dark World');
  const cards = [grapha, grapha, broww];
  for (const name of ['Dark World Dealings', 'Trance Archfiend']) {
    const source = card(name);
    const links = fitLinks(source, cards, []);
    assert.deepEqual(
      new Set(links.filter((l) => l.kind === 'discard-effect').map((l) => l.partnerId)),
      new Set([grapha.id, broww.id]),
    );
    assert.equal(links.length, 2, 'copies do not inflate distinct links');
    assert.ok(links.every((l) => l.sourceId === source.id));
  }
  for (const name of ['Lightning Vortex', 'Monster Reincarnation', 'Hand Destruction'])
    assert.ok(fitLinks(card(name), cards, []).every((l) => l.kind !== 'discard-effect'));
});
test('Deck Helper only recognizes compatible printed Xyz material and actual banish recovery', () => {
  const dandy = card('Dandylion');
  const hare = card('Bujingi Hare');
  const amaterasu = card('Bujinki Amaterasu');
  const leviathan = card('Number 17: Leviathan Dragon');
  assert.ok(
    fitLinks(leviathan, [dandy], [leviathan]).some(
      (l) => l.kind === 'detach-trigger' && l.partnerId === dandy.id && l.sourceId === leviathan.id,
    ),
  );
  assert.ok(fitLinks(c5, [dandy], [c5]).every((l) => l.kind !== 'detach-trigger'));
  assert.ok(
    fitLinks(amaterasu, [hare], [amaterasu]).some(
      (l) => l.kind === 'banish-cycle' && l.partnerId === hare.id,
    ),
  );
  assert.ok(fitLinks(amaterasu, [dandy], [amaterasu]).every((l) => l.kind !== 'banish-cycle'));
});
test('Deck Helper does not nominate high-level generic search or unindexed standalone staples', () => {
  const marker = [card('Tin Goldfish').id, card('Goblindbergh').id];
  const snapshot = structuredClone(c5Deck);
  const a = review(c5Deck, c5, marker);
  assert.deepEqual(a, review(c5Deck, c5, marker), 'repeatable fixed input');
  assert.deepEqual(c5Deck, snapshot, 'no input mutation');
  const protectedCards = [
    card('Dark Hole').id,
    card('Book of Moon').id,
    card('Soul Charge').id,
    card('Rank-Up-Magic Astral Force').id,
    ...marker,
  ];
  for (const swap of a.swaps) {
    assert.ok(!protectedCards.includes(swap.cut));
    assert.notEqual(swap.add, card('Vampire Dragon').id);
    assert.ok(swap.goalAccess && swap.goalAccess.proposed >= swap.goalAccess.baseline);
    assert.ok(swap.newPartners > swap.previousPartners);
    const next = editDeck(c5Deck, 'main', swap.add, swap.cut, catalog);
    assert.notEqual(next, null);
    assert.deepEqual(deckErrors(next, catalog), []);
    assert.equal(next.main.length, c5Deck.main.length);
  }
  console.log(
    'C5 guarded swaps:',
    a.swaps.map((s) => catalog.get(s.cut).name + ' → ' + catalog.get(s.add).name),
  );
});
test('Deck Helper exact marker risk is not a brick or win-rate label and keeps unknown null', () => {
  const marks = [...new Set(BUJIN_MARKERS)];
  const result = review(bujinDeck, bujin, marks);
  const copies = bujinDeck.main.filter((id) => marks.includes(id)).length;
  assert.equal(result.noMarker, 1 - atLeastOne(bujinDeck.main.length, copies, 6));
  assert.equal(result.nextMarker, copies / (bujinDeck.main.length - 6));
  assert.equal(result.monsters + result.spells + result.traps, bujinDeck.main.length);
  const unknown = reviewDeckFit(bujinDeck, [], catalog, profiles, {
    markers: new Set(),
    anchor: bujin.id,
    seed: 64,
    handSize: 6,
  });
  assert.equal(unknown.noMarker, null);
  assert.equal(unknown.nextMarker, null);
  assert.deepEqual(unknown.swaps, []);
});
test('Deck Helper abstains if no legal candidates and finds a genuinely uncovered requirement', () => {
  const fossil = card('Fossil Dig');
  const deck = editDeck(bujinDeck, 'main', fossil.id, card('Forbidden Lance').id, catalog);
  assert.ok(deck && !deckErrors(deck, catalog).length);
  const result = review(deck, bujin, BUJIN_MARKERS);
  assert.ok(result.dependencies.includes(fossil.id));
  const swap = result.swaps.find((x) => x.cut === fossil.id);
  assert.ok(swap, 'at least one supported substitution for unusable Dinosaur search');
  assert.ok(swap.links.some((x) => x.kind !== 'family-support'));
  assert.ok(
    !swap.links.some((x) => x.partnerId === fossil.id),
    'removed card cannot support its replacement',
  );
  assert.deepEqual(deckErrors(editDeck(deck, 'main', swap.add, swap.cut, catalog), catalog), []);
  const illegal = { ...deck, main: deck.main.slice(0, 10) };
  assert.deepEqual(review(illegal, bujin, BUJIN_MARKERS).swaps, []);
});

test('Deck Helper declines otherwise tempting multi-card hand friction', () => {
  const photon = card('Photon Veil');
  assert.ok(HIGH_HAND_FRICTION.has(photon.id));
  const yamato = card('Bujin Yamato');
  const deck = editDeck(
    bujinDeck,
    'main',
    card('Fossil Dig').id,
    card('Forbidden Lance').id,
    catalog,
  );
  const links = fitLinks(
    photon,
    deck.main.map((id) => catalog.get(id)),
    deck.extra.map((id) => catalog.get(id)),
  );
  assert.ok(links.length >= 2, 'Photon Veil has targets on paper');
  const result = reviewDeckFit(
    deck,
    [
      {
        card: photon,
        score: 100,
        cohortHits: 0,
        cohortSize: 0,
        globalHits: 0,
        reasons: ['resource-fit'],
        roles: [],
      },
    ],
    catalog,
    profiles,
    {
      markers: new Set(BUJIN_MARKERS),
      anchor: yamato.id,
      seed: 64,
      handSize: 6,
    },
  );
  assert.deepEqual(
    result.swaps,
    [],
    'three-LIGHT hand requirement outweighs the static search fit',
  );
});
