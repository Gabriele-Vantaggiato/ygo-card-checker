import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReplayManifest,
  readReplayManifest,
} from '../../src/app/core/duel-lab/replay-manifest.ts';
const deck = { main: Array(40).fill(1), extra: [], side: [], hidden: ['do not export'] };
const selection = {
  index: 0,
  series: {
    source: 'adaptive',
    label: 'Test',
    deck,
    opponent: deck,
    opponentName: 'CPU',
    cpuProfile: 'rogue-goat',
    opponentCpuProfile: 'rogue-goat',
    goalId: null,
    goalPolicy: false,
    engineVersion: '0.2.67',
    simulationSignature: 'a'.repeat(64),
    maxTurns: 50,
    maxDecisions: 1500,
    rows: [
      {
        seed: 64,
        testedSeat: 0,
        result: 'win',
        turns: 6,
        decisions: 90,
        lp: [8000, 0],
        decisionTranscriptHash: 'b'.repeat(64),
        hiddenHand: [123],
      },
    ],
    hidden: 'secret',
  },
};
test('Replay export whitelists reproducible setup and strips hidden state', () => {
  const manifest = buildReplayManifest(selection);
  assert.ok(manifest);
  const text = JSON.stringify(manifest);
  assert.ok(!text.includes('hidden'));
  assert.ok(!text.includes('secret'));
  assert.equal(manifest.selection.series.simulationSignature, 'a'.repeat(64));
  assert.deepEqual(readReplayManifest(text), manifest.selection);
  assert.equal(selection.series.deck.hidden.length, 1);
});
test('Rejects unknown schema, oversized, malformed and unverified replay', () => {
  assert.equal(readReplayManifest('broken'), null);
  assert.equal(readReplayManifest(' '.repeat(200001)), null);
  assert.equal(readReplayManifest(JSON.stringify({ schema: 'wrong', selection })), null);
  assert.equal(buildReplayManifest({ ...selection, index: 12 }), null);
  assert.equal(
    buildReplayManifest({ ...selection, series: { ...selection.series, simulationSignature: '' } }),
    null,
  );
});
