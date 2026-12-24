import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  rank4Blueprint,
  recommend,
} from '../../src/app/core/duel-lab/deck-engine.ts';
import { bujinBlueprint } from '../../src/app/core/duel-lab/bujin-blueprint.ts';
import { assessSupport } from '../../src/app/core/duel-lab/synergy-recommender.ts';
import { SUPPORT_INDEX } from '../../src/app/core/duel-lab/support-index.generated.ts';
import {
  SupportTrait as S,
  hasTrait,
  familyMatches,
  matchesResource,
} from '../../src/app/core/duel-lab/support-model.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
  json('formats.json').find((x) => x.id === 'hat').cardPoolEndDate,
);
const profiles = new Map(
  Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, p]) => [+id, p]),
);
const corpus = json('deck-roulette/hat.json').decks.filter((d) => !deckErrors(d, catalog).length);
const name = (n) => {
  const c = [...catalog.values()].find((c) => c.name === n);
  assert.ok(c, n);
  return c;
};
const c5 = name('Number C5: Chaos Chimera Dragon'),
  bujin = name('Bujin Yamato'),
  grapha = name('Grapha, Dragon Lord of Dark World');
const rankDeck = rank4Blueprint(c5, catalog).deck,
  bujinDeck = bujinBlueprint(bujin, catalog);
const partialDW = {
  main: [
    34230233, 34230233, 34230233, 60228941, 60228941, 79126789, 79126789, 33731070, 33731070,
    74117290, 74117290, 33017655, 33017655, 16435215,
  ],
  extra: [],
  side: [],
};
const check = (card, deck, goal) =>
  assessSupport(typeof card === 'string' ? name(card) : card, deck, goal.id, catalog);
const rs = (deck, goal, n = 24) =>
  recommend(deck, goal.id, catalog, profiles, corpus, 'main', true, n);
const ids = (x) => new Set(x.map((v) => v.card.id));
test('generated cues cover real HAT cards only and carry no raw text or Lua', () => {
  assert.ok(Object.keys(SUPPORT_INDEX).length > 2500);
  assert.ok(Object.keys(SUPPORT_INDEX).every((id) => catalog.has(+id)));
  assert.ok(
    Object.values(SUPPORT_INDEX).every((c) =>
      Object.keys(c).every((k) =>
        ['named', 'families', 'gates', 'sends', 'discards', 'traits'].includes(k),
      ),
    ),
  );
  console.log('Support cues', Object.keys(SUPPORT_INDEX).length, '/', catalog.size);
});
test('C5: absent Lightsworn, Archfiend and Infernity engines are not useful search packages', () => {
  const top = rs(rankDeck, c5),
    got = ids(top);
  for (const n of [
    'Charge of the Light Brigade',
    'Solar Recharge',
    'Archfiend Heiress',
    'Infernity Archfiend',
    'Blue Dragon Summoner',
  ]) {
    assert.equal(got.has(name(n).id), false, n);
    assert.equal(check(n, rankDeck, c5).dependencyMissing, true, n);
  }
  assert.equal(
    check('Blue Dragon Summoner', rankDeck, c5).graveSetup,
    false,
    'field-to-GY trigger is not a deck mill',
  );
  assert.equal(
    check('Archfiend Heiress', rankDeck, c5).graveSetup,
    false,
    'GY trigger without a legal search target',
  );
  assert.equal(check('Wulf, Lightsworn Beast', rankDeck, c5).conditional, true);
  assert.equal(check('Wulf, Lightsworn Beast', rankDeck, c5).graveSources, 1);
  assert.ok(check('Reinforcement of the Army', rankDeck, c5).resourceFit);
  assert.ok(top[0].reasons.includes('rankup'));
  console.log(
    'C5 top 8',
    top
      .slice(0, 8)
      .map((x) => x.card.name)
      .join(' | '),
  );
});
test('not a global blacklist: Charge gains a compatible target in an actual Lightsworn core', () => {
  const d = {
    main: [
      name('Raiden, Hand of the Lightsworn').id,
      name('Lumina, Lightsworn Summoner').id,
      name('Lyla, Lightsworn Sorceress').id,
    ],
    extra: [],
    side: [],
  };
  const target = name('Charge of the Light Brigade'),
    goal = name('Raiden, Hand of the Lightsworn');
  const a = check(target, d, goal);
  assert.equal(a.dependencyMissing, false);
  assert.equal(a.resourceFit, true);
  assert.equal(a.positiveFamily, true);
  assert.ok(ids(rs(d, goal, 80)).has(target.id));
});
test('Bujin: real family and Beast/Beast-Warrior tech outweigh unrelated generic co-presence', () => {
  const top = rs(bujinDeck, bujin);
  assert.ok(top.slice(0, 10).filter((x) => familyMatches(x.card, 'bujin')).length >= 8);
  assert.ok(check('Horn of the Phantom Beast', bujinDeck, bujin).resourceFit);
  assert.ok(
    check('Horn of the Phantom Beast', bujinDeck, bujin).conditional,
    'field equip is situational',
  );
  assert.equal(check('Fossil Dig', bujinDeck, bujin).dependencyMissing, true);
  assert.ok(check('Brotherhood of the Fire Fist - Bear', bujinDeck, bujin).positiveFamily);
  console.log(
    'Bujin top 8',
    top
      .slice(0, 8)
      .map((x) => x.card.name)
      .join(' | '),
  );
});
test('Dark World: actual own-side effect discard differs from cost, opponent discard, hand send and lore', () => {
  const top = rs(partialDW, grapha),
    got = ids(top);
  for (const n of [
    'Dark Smog',
    'Fabled Raven',
    'Trance Archfiend',
    'The Gates of Dark World',
    'Dark World Dealings',
  ]) {
    const a = check(n, partialDW, grapha);
    assert.ok(a.discardProvider && a.discardEffect, n);
    assert.ok(got.has(name(n).id), n);
  }
  for (const n of ['Lightning Vortex', 'Monster Reincarnation']) {
    const a = check(n, partialDW, grapha);
    assert.equal(a.discardCost, true, n);
    assert.equal(a.discardEffect, false, n);
  }
  for (const n of [
    'Hand Destruction',
    'Fuh-Rin-Ka-Zan',
    'Dark Coffin',
    'Goe Goe the Gallant Ninja',
    'Commander of Swords',
    'Ceruli, Guru of Dark World',
  ]) {
    assert.equal(check(n, partialDW, grapha).discardProvider, false, n);
  }
  for (const n of ['Dark Blade', 'Woodborg Inpachi', 'Mad Lobster']) {
    assert.equal(familyMatches(name(n), 'dark world'), false, n);
    assert.equal(got.has(name(n).id), false, n);
  }
  assert.equal(check('Infernity Inferno', partialDW, grapha).dependencyMissing, true);
  assert.equal(check('Infernity Inferno', partialDW, grapha).discardProvider, false);
  console.log(
    'Dark World cross-family suggestions',
    top
      .filter((x) => x.reasons.includes('discard-effect') && !x.reasons.includes('family'))
      .map((x) => x.card.name)
      .join(' | '),
  );
});
test('negative quoted mentions and resource kind/rank guard', () => {
  const gate = SUPPORT_INDEX[name('Xyz Universe').id].gates.find((g) =>
    g.monsterKinds?.includes('xyz'),
  );
  assert.ok(gate.excludedFamilies.includes('number'));
  assert.equal(matchesResource(c5, gate), false, 'except Number');
  assert.ok(matchesResource(name('Queen Dragun Djinn'), gate));
  assert.ok(!SUPPORT_INDEX[name('Xyz Universe').id].families?.includes('number'));
  const f = SUPPORT_INDEX[name('Instant Fusion').id].gates[0];
  assert.equal(matchesResource(name('Queen Dragun Djinn'), f), false);
  assert.equal(
    check('Instant Fusion', { main: rankDeck.main, extra: [c5.id], side: [] }, c5)
      .dependencyMissing,
    true,
  );
});
test('determinism, limits and untouched deck', () => {
  const before = JSON.stringify(rankDeck);
  assert.deepEqual(rs(rankDeck, c5, 80), rs(rankDeck, c5, 80));
  assert.equal(JSON.stringify(rankDeck), before);
  for (const candidate of rs(rankDeck, c5, 200))
    assert.ok(catalog.has(candidate.card.id) && candidate.reasons.length > 0);
});
