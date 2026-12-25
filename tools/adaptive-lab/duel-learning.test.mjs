import assert from 'node:assert/strict';
import test from 'node:test';
import { createLearningObserver } from '../rogue-duel/learning-observer.mjs';
import {
  applyLearningSwap,
  handLearning,
  mergeHandLearning,
  latestHandLearning,
  rejectedLearningSwap,
  batchLearning,
  mergeLearning,
  liveLearning,
  learningSummary,
  selectLearningSwaps,
  evaluateLearningComparison,
  observationValid,
} from '../../src/app/core/duel-lab/duel-learning.ts';

const deck = { main: [1, 1, 2, 2, 3, ...Array(35).fill(4)], extra: [], side: [] };
const foe = { ...deck, main: [...deck.main].reverse() };
const obs = {
  version: 1,
  opening: [1, 1, 2, 3, 4],
  seen: [1, 2, 3, 4],
  leftHand: [2, 3],
  retained: [1, 4],
  ownTurns: 2,
  emptyOwnTurns: 1,
  lostBoard: true,
  rebuilt: true,
};
const row = (seed, result = 'loss', seat = 0) => ({
  seed,
  testedSeat: seat,
  result,
  turns: 5,
  decisions: 33,
  lp: [100, 0],
  decisionTranscriptHash: 'a'.repeat(64),
  learning: obs,
});
const report = (results, extra = {}) => ({
  status: 'complete',
  simulationSignature: 'b'.repeat(64),
  cpuProfile: 'rogue-goat',
  opponentCpuProfile: 'rogue-goat',
  results,
  ...extra,
});
test('records only valid completed observations; deduplicates replayed seeds and separates contexts', () => {
  const results = batchLearning(
    deck,
    foe,
    report([row(1), row(2, 'failed'), row(3, 'capped'), row(4, 'win', 1)]),
  );
  assert.equal(results.length, 2);
  assert.equal(mergeLearning(results, results).length, 2);
  const forced = batchLearning(deck, foe, report([row(1)], { training: true }));
  const guided = batchLearning(deck, foe, report([row(1)], { goalPolicy: true, goalId: 2 }));
  const old = batchLearning(deck, foe, report([row(5)], { simulationSignature: 'c'.repeat(64) }));
  assert.equal(
    liveLearning(mergeLearning([...old, ...results], [...forced, ...guided]), deck, 'rogue-goat')
      .length,
    2,
  );
  assert.equal(observationValid({ ...obs, seen: [1, 2, 3, 4, 99] }, deck.main), false);
  assert.equal(observationValid({ ...obs, opening: [1, 1, 1, 3, 4] }, deck.main), false);
  const summary = learningSummary(results, deck);
  assert.equal(summary.rebuilt, 2);
  assert.equal(summary.cards.find((x) => x.id === 1).retained, 2);
  assert.equal(summary.cards.find((x) => x.id === 2).left, 2);
});
test('own-hand telemetry observes transitions and never queries opponent private zones', () => {
  let hand = [1, 1, 2, 3, 4],
    board = [];
  const engine = {
    viewedBy(seat, fn) {
      assert.equal(seat, 1);
      return fn();
    },
    query(seat, zone) {
      assert.equal(seat, 1);
      return (zone === 1 ? hand : board).map((code) => ({ code }));
    },
  };
  const o = createLearningObserver(engine, 1, { OcgLocation: { HAND: 1, MZONE: 2 } }, deck.main);
  o.capture({ turn: 1, player: 1 });
  hand = [1, 1, 3, 4];
  board = [2];
  o.capture({ turn: 1, player: 1 });
  o.capture({ turn: 2, player: 0 });
  board = [];
  o.capture({ turn: 2, player: 0 });
  board = [3];
  hand = [1, 1, 4];
  o.capture({ turn: 3, player: 1 });
  assert.deepEqual(o.finish().opening, [1, 1, 2, 3, 4]);
  assert.deepEqual(o.finish().leftHand, [2, 3]);
  assert.equal(o.finish().rebuilt, true);
  assert.equal(o.finish().retained.includes(1), true);
});
test('candidate must improve whole-deck wins across complete paired matchups', () => {
  const p = {
    base: [row(1, 'loss'), row(1, 'loss', 1), row(2, 'win'), row(2, 'win', 1)],
    variant: [row(1, 'win'), row(1, 'loss', 1), row(2, 'win'), row(2, 'win', 1)],
    expected: 4,
  };
  assert.equal(evaluateLearningComparison([p, p, p]).promising, true);
  assert.equal(
    evaluateLearningComparison([p, p, { ...p, variant: p.variant.slice(1) }]).promising,
    false,
  );
  assert.equal(
    evaluateLearningComparison([
      p,
      p,
      { ...p, variant: p.base.map((r) => ({ ...r, result: 'loss' })) },
    ]).promising,
    false,
  );
});
test('ratio hypothesis protects the core and uses observed hand friction', () => {
  const d = {
    main: [1, 1, 2, 2, ...Array.from({ length: 36 }, (_, i) => i + 10)],
    extra: [],
    side: [],
  };
  const cards = new Map(
    [...new Set(d.main)].map((id) => [
      id,
      { id, name: 'Card ' + id, type: 'Effect Monster', race: 'Warrior', level: 4, max: 3 },
    ]),
  );
  const rows = batchLearning(
    d,
    foe,
    report(
      Array.from({ length: 5 }, (_, i) => ({
        ...row(i),
        learning: {
          ...obs,
          opening: [1, 1, 2, 10, 11],
          seen: [1, 2, 10, 11],
          leftHand: [2],
          retained: [1],
        },
      })),
    ),
  );
  assert.equal(rows.length, 5);
  assert.deepEqual(selectLearningSwaps(rows, d, cards, new Map(), new Set(), [])[0], {
    cut: 1,
    add: 2,
    kind: 'ratio',
  });
  assert.equal(selectLearningSwaps(rows, d, cards, new Map(), new Set([1]), []).length, 0);
});

test('hand observations persist by multiset, marker criterion and seed, never count as wins', () => {
  const r = {
    seed: 1,
    trials: 100,
    handSize: 5,
    openerRate: 0.6,
    cardObservations: [{ id: 1, seen: 20, noMarker: 10, duplicates: 2 }],
  };
  const h = handLearning(deck, [2, 3], r);
  const entries = mergeHandLearning([h], h);
  assert.equal(entries.length, 1);
  assert.equal(
    latestHandLearning(entries, { ...deck, main: [...deck.main].reverse() }, [3, 2], 5).noMarker,
    0.4,
  );
  assert.equal(latestHandLearning(entries, deck, [1], 5), null);
});
test('tested losing swap is not endlessly proposed after enough paired duels', () => {
  const distinct = {
    main: [1, 1, 2, 2, ...Array.from({ length: 36 }, (_, i) => i + 10)],
    extra: [],
    side: [],
  };
  const catalog = new Map(
    distinct.main.map((id) => [id, { id, name: 'C' + id, type: 'Effect Monster', max: 3 }]),
  );
  const variant = applyLearningSwap(distinct, { cut: 1, add: 2, kind: 'ratio' }, catalog);
  assert.equal(variant.main[0], 1);
  assert.equal(variant.main[1], 2);
  const make = (d, opponent, result) =>
    batchLearning(
      d,
      opponent,
      report(
        Array.from({ length: 4 }, (_, i) => ({
          ...row(i, result),
          learning: {
            ...obs,
            opening: [1, 2, 2, 10, 11],
            seen: [1, 2, 10, 11],
            leftHand: [2],
            retained: [1],
          },
        })),
      ),
    );
  const rows = [];
  for (let i = 0; i < 3; i++) {
    const opp = { ...distinct, main: [...distinct.main.slice(0, -1), 100 + i] };
    rows.push(...make(distinct, opp, 'win'), ...make(variant, opp, 'loss'));
  }
  assert.equal(rejectedLearningSwap(rows, distinct, variant, 'rogue-goat'), true);
  assert.equal(rejectedLearningSwap(rows.slice(0, 8), distinct, variant, 'rogue-goat'), false);
});

test('goal observation survives re-import and distinguishes conditional wins from access', () => {
  const target = { ...deck, extra: [20, 21] };
  const a = batchLearning(target, foe, report([row(1, 'win'), row(2, 'loss')]));
  const b = batchLearning(
    target,
    foe,
    report(
      [
        { ...row(1, 'win'), goalReached: true, goalTurn: 2 },
        { ...row(2, 'loss'), goalReached: false, goalTurn: null },
      ],
      { goalId: 20 },
    ),
  );
  const c = batchLearning(
    target,
    foe,
    report([{ ...row(1, 'win'), goalReached: false, goalTurn: null }], { goalId: 21 }),
  );
  const rows = mergeLearning(mergeLearning(a, b), c);
  assert.equal(rows.length, 2);
  assert.deepEqual(learningSummary(rows, target, 20).goal, {
    observed: 2,
    seen: 1,
    winsWith: 1,
    winsWithout: 0,
  });
  assert.deepEqual(learningSummary(rows, target, 21).goal, {
    observed: 1,
    seen: 0,
    winsWith: 0,
    winsWithout: 1,
  });
});
