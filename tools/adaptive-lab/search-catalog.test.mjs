import '@angular/compiler';
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { CardSearchIndexService } from '../../src/app/services/card-search-index.service.ts';
import { buildSearchFacets, isSetMember } from '../../src/app/models/search-dictionary.model.ts';
import {
  normalizeAdvancedSearchFilters,
  readAdvancedSearchParams,
} from '../../src/app/models/card-search-filters.model.ts';
import { bannedMechanicFor } from '../../src/app/utils/format-mechanics.utils.ts';
const read = (name) =>
  JSON.parse(
    fs.readFileSync(
      new URL('../../src/assets/data/card-knowledge/' + name + '.json', import.meta.url),
    ),
  );
const entries = read('search-index'),
  native = read('native-metadata'),
  dictionary = read('search-dictionary'),
  legality = read('format-legality');
const hat = new Set(
  entries
    .filter(
      (x) =>
        legality.playable[x.id]?.includes('hat') &&
        !bannedMechanicFor('hat', x.type) &&
        !/Skill Card|Token/i.test(x.type),
    )
    .map((x) => x.id),
);
const filter = (f = {}, q = '', nameOnly = false, allowed) =>
  CardSearchIndexService.prototype.filterIndex.call(
    {},
    entries,
    q,
    f,
    native,
    dictionary,
    nameOnly,
    allowed,
  );
test('all catalog archetypes, types, races and real native families are exposed', () => {
  const f = buildSearchFacets(entries, native, dictionary, 'it');
  assert.equal(f.archetypes.length, 662);
  assert.equal(f.types.length, 29);
  assert.equal(f.races.length, 86);
  assert.equal(f.sets.length, 614);
  assert.equal(f.sets.find((x) => x.value === '8').count, 163);
  assert.equal(Object.keys(dictionary.italian).length, 13441);
  assert.equal(Object.keys(dictionary.sets).length, 598);
});
test('native parent and subfamily memberships are distinct, compatible but never by name substring', () => {
  assert.equal(isSetMember([0x6008], 8), true);
  assert.equal(isSetMember([0x6008], 0x3008), false);
  assert.equal(isSetMember([0x3008], 0x3008), true);
  assert.equal(isSetMember([0x3008], 6), false);
});
test('complete HAT intersection, stable sorting, pagination and no unsupported mechanics', () => {
  assert.equal(hat.size, 6083);
  const ids = filter({ setcode: '8', nativeType: 'mdpro:type:64', sort: 'atk' }, '', false, hat);
  assert.equal(ids.length, 48);
  assert.equal(entries.find((x) => x.id === ids[0]).atk, 3500);
  assert.equal(new Set([...ids.slice(0, 20), ...ids.slice(20, 40), ...ids.slice(40)]).size, 48);
  assert.ok(ids.every((id) => hat.has(id)));
  assert.equal(filter({ setcode: '6' }, '', false, hat).length, 21);
});
test('exact passcode, Italian name and effect text without relying on live API', () => {
  assert.deepEqual(filter({}, '69757518', true), [69757518]);
  assert.ok(filter({}, 'Drago Chimera del Chaos', true).includes(69757518));
  assert.equal(filter({}, 'GY').length, filter({}, 'graveyard').length);
});
test('composable filters fail closed for absent native metadata and invalid URL state is sanitized', () => {
  const id = filter({ nativeType: 'mdpro:type:4096', nativeCategory: 'mdpro:category:8' });
  assert.ok(id.every((i) => native.entries[i]?.[2]));
  assert.deepEqual(
    normalizeAdvancedSearchFilters({
      setcode: '99999',
      nativeType: 'evil',
      legalOnly: 'maybe',
      sort: 'unknown',
    }),
    {},
  );
  assert.deepEqual(
    readAdvancedSearchParams(
      new URLSearchParams('setcode=8&nativeType=mdpro%3Atype%3A64&legalOnly=yes&sort=atk'),
    ),
    { nativeType: 'mdpro:type:64', setcode: '8', legalOnly: 'yes', sort: 'atk' },
  );
});

test('Eyes Dragon discovery is separate from native archetype membership; every legal count is exact', () => {
  const facets = buildSearchFacets(entries, native, dictionary, 'it', hat);
  const counts = [
    ['59', 7],
    ['153', 1],
    ['221', 5],
    ['4219', 5],
    ['12411', 2],
  ];
  for (const [code, n] of counts) {
    assert.equal(facets.sets.find((x) => x.value === code).playableCount, n);
    assert.equal(filter({ setcode: code }, '', false, hat).length, n);
  }
  const name = filter({ nameTerms: 'Eyes Dragon' }, '', false, hat);
  assert.equal(name.length, 20);
  assert.ok(name.some((id) => entries.find((x) => x.id === id).name === 'Blue-Eyes White Dragon'));
  assert.ok(name.some((id) => entries.find((x) => x.id === id).name === 'Red-Eyes Black Dragon'));
  assert.equal(facets.archetypes.find((x) => x.value === '-Eyes Dragon').playableCount, 0);
  assert.ok(facets.sets.every((x) => x.playableCount <= x.count));
});

test('multiple options are exact unions in each row, intersections across rows', () => {
  const single = (attribute, levels) => filter({ attribute, levels }, '', false, hat);
  const a = single('DARK', '4'),
    b = single('LIGHT', '4'),
    c = single('DARK', '6'),
    d = single('LIGHT', '6');
  const expected = [...new Set([...a, ...b, ...c, ...d])].sort((a, b) => a - b);
  assert.deepEqual(
    filter({ attribute: 'DARK|LIGHT', levels: '4|6' }, '', false, hat).sort((a, b) => a - b),
    expected,
  );
  assert.ok(expected.length > a.length);
  const xyz = filter({ nativeType: 'mdpro:type:8388608' }, '', false, hat);
  const synchro = filter({ nativeType: 'mdpro:type:8192' }, '', false, hat);
  assert.deepEqual(
    filter({ nativeType: 'mdpro:type:8388608|mdpro:type:8192' }, '', false, hat).sort(
      (a, b) => a - b,
    ),
    [...new Set([...xyz, ...synchro])].sort((a, b) => a - b),
  );
  assert.deepEqual(
    readAdvancedSearchParams(new URLSearchParams('attribute=DARK%7CLIGHT&levels=6%7C4%7C99%7C4')),
    { attribute: 'DARK|LIGHT', levels: '4|6' },
  );
});

test('Geargia parent and Geargiano child resolve exact HAT membership independently', () => {
  const geargia = filter({ setcode: '114' }, '', false, hat);
  const child = filter({ setcode: '4210' }, '', false, hat);
  assert.equal(geargia.length, 6);
  assert.equal(child.length, 2);
  assert.ok(child.every((x) => geargia.includes(x)));
  const label = filter({ archetype: 'Geargia' }, '', false, hat);
  assert.equal(label.length, 7);
  assert.equal(
    entries.find((c) => label.includes(c.id) && !geargia.includes(c.id))?.name,
    'Gear Gigant X',
  );
});
