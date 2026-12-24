import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BATCH_CPU_PROFILES,
  isBatchCpuProfile,
  supportedBatchProfiles,
} from '../../src/app/core/duel-lab/cpu-profile.ts';
import { CPU_PROFILES, validatedCpuProfile } from '../rogue-duel/cpu-profiles.mjs';
test('all batch profile IDs agree across bridge, Intent, Adaptive and replay', () => {
  assert.deepEqual(
    BATCH_CPU_PROFILES.map((p) => p.id),
    CPU_PROFILES.map((p) => p.id),
  );
  for (const p of CPU_PROFILES) {
    assert.ok(isBatchCpuProfile(p.id));
    assert.equal(validatedCpuProfile(p.id), p.id);
  }
  assert.equal(isBatchCpuProfile('anything'), false);
  assert.throws(() => validatedCpuProfile('anything'));
  assert.deepEqual(
    supportedBatchProfiles([{ id: 'hat-v1' }, { id: 'unknown' }, 'hat-scrap-v1']).map((p) => p.id),
    ['rogue-goat', 'hat-v1', 'hat-scrap-v1'],
  );
  assert.deepEqual(
    supportedBatchProfiles(null).map((p) => p.id),
    ['rogue-goat'],
  );
});
