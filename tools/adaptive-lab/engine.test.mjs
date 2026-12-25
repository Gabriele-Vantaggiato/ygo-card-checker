import { familyFacets, matchesFamily } from '../../src/app/core/duel-lab/family-filters.ts';
import {
  validTrainingOpponents,
  YGORD_0268_TRAINING,
} from '../../src/app/core/duel-lab/training-opponents.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCardForFormat,
  NON_COMPETITIVE_CARD_IDS,
} from '../card-knowledge-db/src/format-legality.ts';
import { validateJob } from '../rogue-duel/common.mjs';
import { readFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  parseYdk,
  serializeYdk,
  editDeck,
  evaluateHands,
  sampleOpening,
  atLeastOne,
  recommend,
  pairedWinDelta,
} from '../../src/app/core/duel-lab/deck-engine.ts';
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
  Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, v]) => [+id, v]),
);
const corpus = json('deck-roulette/hat.json').decks.filter((d) => !deckErrors(d, catalog).length);
test('real HAT dataset and verified references', () => {
  assert.ok(catalog.size > 5000);
  assert.ok(corpus.length > 100);
  assert.ok(catalog.has(41386308));
  assert.equal(catalog.has(12580477), false);
  assert.ok(corpus.every((d) => deckErrors(d, catalog).length === 0));
  console.log('Legal catalog', catalog.size, 'validated references', corpus.length);
});
test('noncompetitive prize and attendance collectibles are excluded from generator, index and bridge', () => {
  const formats = json('formats.json');
  const index = json('card-knowledge/format-legality.json');
  for (const id of NON_COMPETITIVE_CARD_IDS) {
    assert.equal(catalog.has(id), false);
    assert.equal(index.playable[id], undefined);
    for (const format of formats)
      assert.equal(
        evaluateCardForFormat(
          {
            id,
            name: 'Collectible',
            tcgDate: '2004-01-01',
            banTcg: null,
            banGoat: null,
            formats: [],
          },
          format,
          null,
        ).maxCopies,
        0,
      );
    assert.throws(
      () =>
        validateJob({
          deck: { ...corpus[0], side: [id] },
          opponent: corpus[0],
          games: 2,
          seed: 64,
        }),
      /not in HAT roster/,
    );
  }
});

test('YDK roundtrip; invalid numbers, missing sections, oversize', () => {
  const d = corpus[0];
  assert.deepEqual(parseYdk(serializeYdk(d)), { main: d.main, extra: d.extra, side: d.side });
  for (const input of [
    '123',
    '#main\n-1',
    '#main\n0',
    '#main\n4294967296',
    '#main\nabc',
    '#main\n' + '1\n'.repeat(91),
  ])
    assert.throws(() => parseYdk(input));
});
test('cross-section cap; invalid cards and placement; edits immutable', () => {
  const d = corpus[0],
    id = d.main[0],
    c = catalog.get(id);
  const bad = { ...d, side: [...d.side, ...Array(c.max + 1).fill(id)] };
  assert.ok(deckErrors(bad, catalog).some((x) => x.startsWith('limit:')));
  assert.ok(deckErrors({ ...d, main: [...d.main, 12580477] }, catalog).includes('card:12580477'));
  assert.equal(editDeck(d, 'main', d.extra[0], null, catalog), null);
  const before = JSON.stringify(d);
  const copy = editDeck(d, 'main', null, id, catalog);
  assert.equal(copy.main.length, d.main.length - 1);
  assert.equal(JSON.stringify(d), before);
});
test('deterministic physical copy sampling and exact access', () => {
  const main = Array.from({ length: 40 }, (_, i) => (i < 3 ? 1 : i + 1));
  for (let t = 0; t < 100; t++)
    assert.deepEqual(sampleOpening(main, 64, t), sampleOpening([...main].reverse(), 64, t));
  const expected = 1 - (37 / 40) * (36 / 39) * (35 / 38) * (34 / 37) * (33 / 36) * (32 / 35);
  assert.ok(Math.abs(atLeastOne(40, 3, 6) - expected) < 1e-12);
  assert.ok(atLeastOne(40, 3, 6) > atLeastOne(40, 3, 5));
  const d = { main, extra: [], side: [] };
  const r = evaluateHands(d, catalog, new Set([1]), [1, 10], 64, 5000);
  assert.ok(Math.abs(r.openerRate - expected) < 0.025);
  assert.ok(r.pairRate > 0 && r.pairRate < r.openerRate);
  assert.deepEqual(r, evaluateHands(d, catalog, new Set([1]), [1, 10], 64, 5000));
  assert.equal(evaluateHands(d, catalog, new Set(), [], 64, 100).openerRate, null);
});
test('legal recommendations from actual corpus', () => {
  const d = corpus[0];
  const r = recommend(d, d.main[0], catalog, profiles, corpus, 'main', true);
  assert.ok(r.length > 0 && r.length <= 24);
  assert.ok(r.every((x) => catalog.has(x.card.id) && !x.card.isExtraDeck && x.reasons.length > 0));
  assert.deepEqual(r, recommend(d, d.main[0], catalog, profiles, corpus, 'main', true));
});
test('matched complete games only', () => {
  const a = [
    { seed: 1, testedSeat: 0, result: 'win' },
    { seed: 2, testedSeat: 1, result: 'failed' },
    { seed: 3, testedSeat: 0, result: 'loss' },
  ];
  const b = [
    { seed: 1, testedSeat: 0, result: 'loss' },
    { seed: 2, testedSeat: 1, result: 'win' },
    { seed: 3, testedSeat: 1, result: 'win' },
  ];
  assert.deepEqual(pairedWinDelta(a, b), { count: 1, baseRate: 1, variantRate: 0, delta: -1 });
  assert.deepEqual(pairedWinDelta([], b), {
    count: 0,
    baseRate: null,
    variantRate: null,
    delta: null,
  });
});
test('C5 route: Astral from rank4 same race/attribute; Argent from rank5; incorrect routes excluded', async () => {
  const { rankUpRoutes, rank4Blueprint, rank4AstralAccess } = await import(
    '../../src/app/core/duel-lab/deck-engine.ts'
  );
  const goal = catalog.get(69757518),
    routes = rankUpRoutes(goal, catalog);
  const astral = routes.find((r) => r.key === 'astral');
  assert.ok(astral.targets.some((c) => c.id === 90726340));
  assert.ok(
    astral.targets.every((c) => c.level === 4 && c.race === 'Dragon' && c.attribute === 'DARK'),
  );
  assert.ok(routes.find((r) => r.key === 'argent').targets.every((c) => c.level === 5));
  assert.ok(!routes.some((r) => r.key === 'limited' || r.key === 'seventh' || r.key === 'quick'));
  const bp = rank4Blueprint(goal, catalog);
  assert.ok(bp);
  assert.equal(bp.deck.main.length, 40);
  assert.deepEqual(deckErrors(bp.deck, catalog), []);
  assert.ok(bp.deck.extra.includes(goal.id) && bp.deck.extra.includes(90726340));
  assert.ok(bp.deck.main.includes(45950291));
  const p = rank4AstralAccess(bp.deck, goal, catalog, 64, 5000, 6);
  assert.ok(p > 0 && p < 1);
  const single = { main: [], extra: [goal.id], side: [] },
    candidates = recommend(single, goal.id, catalog, profiles, corpus, 'main', true);
  assert.ok(candidates[0].card.id === 45950291 || candidates[0].card.id === 94220427);
  assert.ok(!candidates.some((c) => c.card.name === 'Chaos Necromancer'));
  console.log('C5 prototype, conservative opening access', p);
});

test('paired replacement preserves physical draw and rejects Wulf as a Normal Summon body', async () => {
  const { pairedSwapOpening, rank4AstralHandAccess, rank4AstralAccess, rank4Blueprint } =
    await import('../../src/app/core/duel-lab/deck-engine.ts');
  const goal = catalog.get(69757518),
    deck = rank4Blueprint(goal, catalog).deck;
  assert.equal(rank4AstralHandAccess([45950291, 65367484, 58996430], deck, catalog), false);
  assert.equal(rank4AstralHandAccess([45950291, 65367484, 28985331], deck, catalog), true);
  const cut = 89882100,
    add = 58996430,
    variant = editDeck(deck, 'main', add, cut, catalog);
  const a = rank4AstralAccess(deck, goal, catalog, 64, 1500, 6),
    b = rank4AstralAccess(variant, goal, catalog, 64, 1500, 6, (i, n) =>
      pairedSwapOpening(deck.main, 64, i, n, cut, add),
    );
  assert.equal(a, b, 'unsupported inert swap must not produce a gain from sampling noise');
  for (let i = 0; i < 100; i++) {
    const orig = sampleOpening(deck.main, 64, i, 6),
      newHand = pairedSwapOpening(deck.main, 64, i, 6, cut, add);
    assert.equal(orig.length, newHand.length);
    assert.ok(orig.every((x, j) => x === newHand[j] || (x === cut && newHand[j] === add)));
  }
});

test('Bujin cycle/compact prototypes are legal, distinct and share Yamato access markers', async () => {
  const { bujinBlueprint, bujinCompact, bujinMetrics, BUJIN_MARKERS } = await import(
    '../../src/app/core/duel-lab/bujin-blueprint.ts'
  );
  const a = bujinBlueprint(catalog.get(32339440), catalog),
    b = bujinCompact(a, catalog);
  assert.ok(a && b);
  assert.deepEqual(deckErrors(a, catalog), []);
  assert.deepEqual(deckErrors(b, catalog), []);
  assert.equal(a.main.length, 40);
  assert.equal(b.main.length, 40);
  assert.equal(a.extra.length, 15);
  assert.equal(b.extra.length, 15);
  assert.ok(BUJIN_MARKERS.every((id) => a.main.includes(id) && b.main.includes(id)));
  const ma = bujinMetrics(a, catalog, 64, 5000),
    mb = bujinMetrics(b, catalog, 64, 5000);
  assert.ok(ma.withDuality >= ma.direct && mb.withDuality >= mb.direct);
  assert.ok(mb.banishDependent < ma.banishDependent);
  assert.equal(bujinBlueprint(catalog.get(69757518), catalog), null);
});

test('0.2.68 training lists all pass both HAT validators, never contaminate historical references', () => {
  const opponents = validTrainingOpponents(catalog);
  assert.equal(opponents.length, 4);
  assert.equal(new Set(opponents.map((o) => o.id)).size, 4);
  for (const d of opponents) {
    assert.deepEqual(deckErrors(d, catalog), []);
    assert.doesNotThrow(() => validateJob({ deck: corpus[0], opponent: d, games: 2, seed: 64 }));
    assert.ok(!corpus.some((x) => x.id === d.id));
  }
  opponents[0].main.pop();
  assert.equal(YGORD_0268_TRAINING[0].main.length, 40);
});

test('native families match hierarchical setcodes and all facet counts, including Geargia', () => {
  const dictionary = json('card-knowledge/search-dictionary.json').sets;
  const opts = familyFacets(catalog.values(), dictionary);
  for (const f of opts) {
    const cards = [...catalog.values()].filter((c) => matchesFamily(c, f.value));
    assert.equal(cards.filter((c) => !c.isExtraDeck).length, f.main, f.value);
    assert.equal(cards.filter((c) => c.isExtraDeck).length, f.extra, f.value);
  }
  const geargia = opts.find((o) => o.value === 'set:114');
  assert.deepEqual([geargia.label, geargia.main, geargia.extra], ['Geargia', 6, 0]);
  const geargiano = opts.find((o) => o.value === 'set:4210');
  assert.deepEqual([geargiano.label, geargiano.main, geargiano.extra], ['Geargiano', 2, 0]);
  const members = [...catalog.values()]
    .filter((c) => matchesFamily(c, 'set:114'))
    .map((c) => c.name)
    .sort();
  assert.deepEqual(
    members,
    [
      'Geargiaccelerator',
      'Geargiagear',
      'Geargiarmor',
      'Geargiano',
      'Geargiano Mk-II',
      'Geargiarsenal',
    ].sort(),
  );
  assert.ok(!members.includes('Gear Gigant X'));
  const editorial = opts.find((o) => o.value === 'label:Geargia');
  assert.deepEqual([editorial.main, editorial.extra], [6, 1]);
});
