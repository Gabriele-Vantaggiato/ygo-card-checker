import test from 'node:test';
import assert from 'node:assert/strict';
import { pairedWinDelta, pairedGoalDelta } from '../../src/app/core/duel-lab/duel-comparison.ts';
test('paired objective comparisons exclude failures, caps and unmatched trials', () => {
  const a = [
    { seed: 64, testedSeat: 0, result: 'win', goalReached: false },
    { seed: 65, testedSeat: 1, result: 'loss', goalReached: false },
    { seed: 66, testedSeat: 0, result: 'capped', goalReached: true },
    { seed: 67, testedSeat: 1, result: 'draw' },
  ];
  const b = [
    { seed: 64, testedSeat: 0, result: 'loss', goalReached: true },
    { seed: 65, testedSeat: 1, result: 'win', goalReached: true },
    { seed: 66, testedSeat: 0, result: 'win', goalReached: true },
    { seed: 67, testedSeat: 0, result: 'win', goalReached: true },
  ];
  assert.deepEqual(pairedGoalDelta(a, b), { count: 2, baseRate: 0, variantRate: 1, delta: 1 });
  assert.deepEqual(pairedWinDelta(a, b), { count: 2, baseRate: 0.5, variantRate: 0.5, delta: 0 });
  assert.deepEqual(pairedGoalDelta(a, []), {
    count: 0,
    baseRate: null,
    variantRate: null,
    delta: null,
  });
});
