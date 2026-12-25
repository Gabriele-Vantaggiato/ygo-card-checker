import '@angular/compiler';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  cardEvidenceManifest,
  EFFECT_EVIDENCE_LABELS,
  matchesPublicEffectEvidence,
  validEvidenceFilter,
} from '../../src/app/models/public-effect-evidence.model.ts';
import { normalizeAdvancedSearchFilters } from '../../src/app/models/card-search-filters.model.ts';
import { CardSearchIndexService } from '../../src/app/services/card-search-index.service.ts';
import { CYCLE_FACTS } from '../../src/app/core/duel-lab/cycle-facts.generated.ts';
import { matchesCycleProfile } from '../../src/app/core/duel-lab/cycle-profile.ts';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p + '.json', import.meta.url)));
const native = json('card-knowledge/native-metadata');
const cross = native.publicComparison;
const gate = json('deck-builder/catalog');
const catalog = buildHatCatalog(
  gate,
  json('card-knowledge/roster').roster,
  json('banlists/hat-2014-04'),
  json('card-knowledge/format-legality'),
);
test('All catalog IDs preserve provenance; HAT missing sources remain unknown', () => {
  assert.equal(Object.keys(cross.cards).length, gate.length);
  assert.equal(cross.coverage.hat.cards, catalog.size);
  assert.equal(cross.coverage.hat.bothNamedAny, 6081);
  assert.deepEqual([...cross.tagDictionary].sort(), Object.keys(EFFECT_EVIDENCE_LABELS).sort());
  for (const card of gate) {
    const row = cross.cards[card.id];
    assert.ok(row, card.name);
    assert.equal(row.length, 11);
    for (const i of [8, 9, 10])
      assert.ok(
        row[i].every((x) => Number.isInteger(x) && x >= 0 && x < cross.tagDictionary.length),
      );
  }
  assert.ok(matchesPublicEffectEvidence(cross, 69757518, 'script:attach-material'));
  assert.ok(matchesPublicEffectEvidence(cross, 94380860, 'script:draw'));
  assert.ok(matchesPublicEffectEvidence(cross, 32339440, 'sources:both'));
  assert.ok(matchesPublicEffectEvidence(cross, 81480461, 'sources:unknown'));
  assert.ok(!matchesPublicEffectEvidence(cross, 32339440, 'script:discard-effect'));
  assert.ok(matchesPublicEffectEvidence(cross, 74117290, 'script:discard-effect'));
  assert.ok(!validEvidenceFilter('script:invented'));
  assert.deepEqual(normalizeAdvancedSearchFilters({ nativeEvidence: 'script:invented' }), {});
  const result = CardSearchIndexService.prototype.filterIndex.call(
    {},
    json('card-knowledge/search-index'),
    '',
    { nativeEvidence: 'script:draw' },
    native,
    null,
    false,
    new Set(catalog.keys()),
  );
  assert.ok(result.includes(94380860));
  assert.ok(!result.includes(32339440));
});
test('Evidence manifest is deterministic, names source revisions, preserves nulls and never contains scripts', () => {
  const snapshot = JSON.stringify(cross.cards[69757518]);
  const manifest = cardEvidenceManifest(cross, 69757518);
  assert.deepEqual(manifest, cardEvidenceManifest(cross, 69757518));
  assert.equal(manifest.categoryMasks.ygord, null);
  assert.ok(manifest.tags.lua.includes('attach-material'));
  assert.equal(manifest.sourceRevisions.mdpro, cross.sourceRevisions.mdpro);
  assert.ok(manifest.sources.includes('Arena ID only'));
  assert.equal(JSON.stringify(cross.cards[69757518]), snapshot);
  assert.equal(cardEvidenceManifest(cross, -1), null);
  assert.equal(cardEvidenceManifest(undefined, 69757518), null);
  assert.ok(!JSON.stringify(manifest).includes('C:\\Users'));
});
test('Cycle labels distinguish discard costs, effect triggers, and field limits', () => {
  assert.ok(matchesCycleProfile(82888408, 'discard-trigger-any'));
  assert.ok(matchesCycleProfile(60228941, 'discard-trigger-effect'));
  assert.ok(matchesCycleProfile(74848038, 'discard-provider-cost'));
  assert.ok(matchesCycleProfile(35059553, 'board-limit'));
  assert.ok(matchesCycleProfile(57734012, 'draw-rankup'));
  assert.deepEqual(native.cycleFacts, CYCLE_FACTS);
  const hits = CardSearchIndexService.prototype.filterIndex.call(
    {},
    json('card-knowledge/search-index'),
    '',
    { cycleProfile: 'discard-trigger-effect' },
    native,
    null,
    false,
    new Set(catalog.keys()),
  );
  assert.ok(hits.includes(60228941));
  assert.ok(!hits.includes(74848038));
});
