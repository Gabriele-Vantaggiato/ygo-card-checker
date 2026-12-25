import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  rank4Blueprint,
} from '../../src/app/core/duel-lab/deck-engine.ts';
import {
  cyclicPlan,
  generateCycleVariants,
} from '../../src/app/core/duel-lab/cycle-construction.ts';
import { Cycle, cycle } from '../../src/app/core/duel-lab/cycle-profile.ts';
import { OPPONENT_GATED_RECYCLERS } from '../../src/app/core/duel-lab/cycle-gates.generated.ts';
const j = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p + '.json', import.meta.url)));
const c = buildHatCatalog(
  j('deck-builder/catalog'),
  j('card-knowledge/roster').roster,
  j('banlists/hat-2014-04'),
  j('card-knowledge/format-legality'),
);
const profiles = new Map(
  Object.entries(j('card-knowledge/semantic').profiles).map(([id, p]) => [+id, p]),
);
const refs = j('deck-roulette/hat').decks.filter((d) => !deckErrors(d, c).length);
const get = (name) => [...c.values()].find((x) => x.name === name);
const c5 = get('Number C5: Chaos Chimera Dragon');
const old = rank4Blueprint(c5, c).deck;
const plan = cyclicPlan(c5, c, profiles, refs);
test('C5 actual generator produces distinct legal variants and preserves old deck', () => {
  assert.deepEqual(plan.reference.deck, old);
  assert.ok(plan.variants.length >= 2);
  assert.ok(plan.recommendation);
  assert.notDeepEqual(plan.recommendation.deck, old);
  assert.deepEqual(
    plan.variants.map((v) => deckErrors(v.deck, c)),
    plan.variants.map(() => []),
  );
  assert.ok(
    plan.variants.every(
      (v) =>
        v.deck.extra.includes(c5.id) &&
        v.deck.extra.includes(90726340) &&
        v.deck.main.includes(45950291),
    ),
  );
  assert.deepEqual(cyclicPlan(c5, c, profiles, refs), plan);
});
test('C5 transfers material based on trigger and actual bridge; Leo searches but Lava support is not invented', () => {
  const v = plan.variants.find((v) => v.deck.main.includes(82293134));
  assert.ok(v);
  assert.ok(
    v.metrics.connections.some(
      (e) => e.card === c5.id && e.partner === 82293134 && e.kind === 'rankup-detach',
    ),
  );
  assert.ok(
    v.metrics.connections.some(
      (e) => e.card === c5.id && e.partner === 19310321 && e.kind === 'material-reload',
    ),
  );
  assert.ok(!v.metrics.connections.some((e) => e.card === c5.id && e.partner === 89609515));
  assert.ok(OPPONENT_GATED_RECYCLERS.has(10275411) && OPPONENT_GATED_RECYCLERS.has(31554054));
  assert.ok(
    plan.variants.every(
      (v) =>
        !v.metrics.connections.some(
          (e) => e.kind === 'material-reload' && OPPONENT_GATED_RECYCLERS.has(e.partner),
        ),
    ),
  );
  assert.equal(c.has(87255382), false, 'Amphisbaena TCG release is outside HAT');
});
test('Amaterasu gets a substantive Bujin starter core and not just generic bodies', () => {
  const p = cyclicPlan(get('Bujinki Amaterasu'), c, profiles, refs);
  const v = p.recommendation;
  assert.ok(v);
  assert.ok(v.deck.main.includes(get('Bujin Yamato').id));
  assert.ok(v.deck.main.includes(get('Bujingi Hare').id));
  assert.ok(v.deck.main.includes(get('Fire Formation - Tenki').id));
  assert.ok(
    v.metrics.connections.some(
      (e) =>
        e.kind === 'banish-cycle' &&
        (e.card === get('Bujinki Amaterasu').id || e.partner === get('Bujinki Amaterasu').id),
    ),
  );
  assert.deepEqual(deckErrors(v.deck, c), []);
});
test('discard and grave cycles do not turn cost discards into Dark World triggers; no invalid or fabricated lists', () => {
  for (const n of [
    'Dark Magician',
    'Grapha, Dragon Lord of Dark World',
    'Scrap Dragon',
    'Fire King High Avatar Garunix',
    'Fortune Lady Dark',
  ]) {
    const goal = get(n),
      p = cyclicPlan(goal, c, profiles, refs);
    for (const v of p.variants) {
      assert.deepEqual(deckErrors(v.deck, c), []);
      assert.ok((goal.isExtraDeck ? v.deck.extra : v.deck.main).includes(goal.id));
      assert.ok(v.metrics.anchorPartners > 0);
      if (n.startsWith('Grapha'))
        assert.equal(
          v.metrics.connections.some(
            (e) => e.kind === 'discard-cost-trigger' && e.partner === goal.id,
          ),
          false,
        );
    }
  }
});
