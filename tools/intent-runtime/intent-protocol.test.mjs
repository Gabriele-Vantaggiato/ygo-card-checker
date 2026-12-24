import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildHatCatalog,
  deckErrors,
  sampleOpening,
} from '../../src/app/core/duel-lab/deck-engine.ts';
import {
  buildProtocol,
  blueprintForGoal,
  resolveGoal,
  isProtocolSnapshot,
  deckFromSections,
  suggestedMarkers,
} from '../../src/app/core/duel-lab/protocol-analysis.ts';
import {
  simulateOpeningHands,
  mainDeckSnapshot,
} from '../../src/app/features/intent-runtime/intent-simulator.ts';
import { planAnchor } from '../../src/app/core/duel-lab/anchor-planner.ts';
import { interpretIntentAction } from '../../src/app/features/intent-runtime/intent-actions.ts';
const read = (f) =>
  JSON.parse(
    readFileSync(new URL('../../src/assets/data/' + f, import.meta.url), 'utf8').replace(
      /^\uFEFF/,
      '',
    ),
  );
const cards = buildHatCatalog(
  read('deck-builder/catalog.json'),
  read('card-knowledge/roster.json').roster,
  read('banlists/hat-2014-04.json'),
  read('card-knowledge/format-legality.json'),
);
const profiles = new Map(
  Object.entries(read('card-knowledge/semantic.json').profiles).map(([id, p]) => [Number(id), p]),
);
const opponents = read('deck-roulette/hat.json')
  .decks.map((d) => ({ ...d, extra: d.extra ?? [], side: d.side ?? [] }))
  .filter((d) => !deckErrors(d, cards).length);
const data = { cards, profiles, opponents };
const goal = resolveGoal('C5', cards);
const deck = blueprintForGoal(goal, cards);
const markers = suggestedMarkers(deck, profiles, true);
const opts = { goalId: goal.id, source: 'blueprint', markers, seed: 64, trials: 500, handSize: 6 };
test('Intent routes C5, explicit Protocollo and legacy hand request separately', () => {
  assert.deepEqual(
    interpretIntentAction(
      'Costruisci un deck HAT attorno a C5, senza Utopia, riparti dopo un negate. Simula 4 duelli.',
    ),
    { kind: 'protocol', goal: 'C5', duels: 4 },
  );
  assert.deepEqual(interpretIntentAction('Protocollo HAT, simula 1500 mani'), {
    kind: 'protocol',
    goal: null,
    duels: null,
  });
  assert.deepEqual(interpretIntentAction('Simula 1.000 mani'), { kind: 'workspace' });
  assert.throws(() => interpretIntentAction('Protocollo Edison'), /solo il profilo HAT/);
  assert.throws(() => interpretIntentAction('Protocollo: simula 99 duelli'), /numero pari/);
});
test('C5 deterministic blueprint is legal, and no unsupported non-Xyz goal fabricated', () => {
  assert.match(goal.name, /Number C5:/);
  assert.equal(deck.main.length, 40);
  assert.equal(deck.extra.length, 15);
  assert.ok(deck.extra.includes(goal.id));
  assert.deepEqual(deckErrors(deck, cards), []);
  assert.equal(
    blueprintForGoal(resolveGoal('Grapha, Dragon Lord of Dark World', cards), cards),
    null,
  );
});
test('Protocol samples exactly the same physical-copy hands as Adaptive', () => {
  const p = buildProtocol(deck, data, opts);
  const snapshot = mainDeckSnapshot(deckFromSections(deck, cards, 'C5 test', 'test').cards);
  const simulation = simulateOpeningHands({
    cards: snapshot,
    seed: 64,
    samples: 500,
    handSize: 6,
    starterIds: markers,
    method: 'adaptive',
  });
  assert.equal(simulation.brickRate, p.risks.noMarker);
  assert.deepEqual(simulation.exampleHands[0], sampleOpening(deck.main, 64, 0, 6));
  assert.deepEqual(p, buildProtocol(deck, data, opts));
  assert.ok(isProtocolSnapshot(p));
  assert.ok(p.routes.some((r) => r.spell === 'Rank-Up-Magic Astral Force'));
  assert.ok(p.access > 0 && p.access < 1);
  assert.equal(p.matches.length, 0);
  assert.ok(Math.abs(p.risks.noMarker + p.risks.singleName + p.risks.diversifiedNames - 1) < 1e-8);
});
test('Works for a legal reference deck without a boss, does not invent a prototype or true brick', () => {
  const ref = opponents[0];
  const chosen = suggestedMarkers(ref, profiles);
  const p = buildProtocol(ref, data, { ...opts, goalId: null, source: 'saved', markers: chosen });
  assert.equal(p.goalId, null);
  assert.equal(p.access, null);
  assert.deepEqual(p.routes, []);
  const unmarked = buildProtocol(ref, data, {
    ...opts,
    goalId: null,
    source: 'saved',
    markers: [],
  });
  assert.equal(unmarked.risks.noMarker, null);
  assert.equal(unmarked.report.openerRate, null);
  assert.throws(
    () => buildProtocol({ main: [], extra: [], side: [] }, data, { ...opts, goalId: null }),
    /Deck non valido/,
  );
});

test('Italian goal, names containing and, and generic anchor snapshot remain distinct from proven combo access', () => {
  const aliases = read('card-knowledge/search-dictionary.json').italian;
  const action = interpretIntentAction(
    'Costruisci un deck HAT attorno a "Mago Nero", analizza debolezze',
  );
  assert.equal(action.goal, 'Mago Nero');
  assert.equal(resolveGoal(action.goal, cards, aliases).id, 46986414);
  assert.equal(
    interpretIntentAction(
      'Costruisci un deck HAT attorno a "Grapha, Dragon Lord of Dark World", analizza',
    ).goal,
    'Grapha, Dragon Lord of Dark World',
  );
  const dm = cards.get(46986414);
  const plan = planAnchor(dm, cards, profiles, opponents);
  const snap = buildProtocol(
    plan.deck,
    { ...data, aliases },
    { ...opts, goalId: dm.id, markers: plan.markers },
  );
  assert.equal(snap.planKind, 'evidence');
  assert.equal(snap.access, null);
  assert.ok(snap.planNotes.length > 1);
  assert.ok(isProtocolSnapshot(snap));
});
