import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getLocalCardMetadata,
  labelMask,
  stringSlots,
  nameMatches,
} from '../rogue-duel/card-metadata.mjs';
import {
  nativeTypeLabels,
  nativeCategoryLabels,
  labelSlots,
  linkArrows,
  matchesNativeFilter,
  isLocalEffectLabels,
} from '../../src/app/models/native-metadata.model.ts';
const index = JSON.parse(
  fs.readFileSync(
    new URL('../../src/assets/data/card-knowledge/native-metadata.json', import.meta.url),
    'utf8',
  ),
);
const e = (id) => index.entries[id];
assert.equal(index.coverage.catalog, 14641);
assert.equal(index.coverage.hat, 6083);
assert.ok(index.coverage.matchedHat >= 6082);
assert.ok(index.coverage.matched >= 14327);
assert.ok(nativeTypeLabels(e(69757518)[2][2], true).includes('Xyz'));
assert.ok(nativeTypeLabels(e(19139516)[2][2], true).includes('Tuner'));
assert.ok(matchesNativeFilter(e(19139516), 'mdpro:type:4096'));
assert.equal(matchesNativeFilter(e(69757518), 'mdpro:type:4096'), false);
assert.equal(matchesNativeFilter(e(19139516), 'mdpro:category:32'), false);
assert.ok(nativeCategoryLabels(2147483648, true).includes('Negate effect'));
assert.deepEqual(labelSlots(labelMask(['a', '', 'b'])), [1, 3]);
assert.equal(stringSlots(['foo']).length, 16);
assert.ok(nameMatches(61032879, 'Synchronized Realm', 'Synch Realm'));
assert.equal(nameMatches(1, 'Definitely not same', 'Different'), false);
assert.equal(linkArrows(170), '↓ ← → ↑');
const link = e(86066372)[2];
assert.equal(link[7], null);
assert.ok(link[10] > 0);
assert.equal(link[5], 4);
const pend = Object.values(index.entries).find(
  (x) => x[2]?.[2] & 0x1000000 && x[2][8] !== null && x[2][9] !== null,
);
assert.ok(pend);
assert.throws(() => getLocalCardMetadata('1;DROP', 'en'), /Invalid/);
assert.throws(() => getLocalCardMetadata(69757518, 'fr'), /Invalid/);
assert.throws(() => getLocalCardMetadata(1, 'en'), /outside/);
assert.equal(
  isLocalEffectLabels(
    { id: 1, language: 'it', source: 'unknown', strings: Array(16).fill(''), fallback: false },
    1,
  ),
  false,
);
console.log(
  'PASS numeric coverage, flags, unsigned categories, Link and scales, label slot and request validation',
);
if (process.argv.includes('--real')) {
  for (const [id, lang] of [
    [69757518, 'it'],
    [35699, 'it'],
    [89631139, 'en'],
  ]) {
    const r = getLocalCardMetadata(id, lang);
    assert.ok(isLocalEffectLabels(r, id));
    if (id === 69757518) {
      assert.equal(r.language, 'it');
      assert.equal(r.source, 'MDPro4');
      assert.ok(r.strings.some(Boolean));
    }
    if (id === 35699) {
      assert.equal(r.language, 'en');
      assert.equal(r.source, 'YGORD All-in-One');
      assert.equal(r.fallback, true);
      assert.ok(r.strings.some(Boolean));
    }
    if (id === 89631139) assert.equal(r.strings.some(Boolean), false);
    console.log(
      'PASS actual local',
      id,
      r.language,
      r.source,
      'slot count',
      r.strings.filter(Boolean).length,
    );
  }
  assert.equal(getLocalCardMetadata(111000561, 'en'), null);
}
