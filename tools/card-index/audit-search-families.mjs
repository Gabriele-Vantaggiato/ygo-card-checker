import fs from 'node:fs';
import assert from 'node:assert/strict';
import { metadataSourceRows, nameMatches } from '../rogue-duel/card-metadata.mjs';
const read = (n) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + n + '.json', import.meta.url)));
const entries = read('card-knowledge/search-index'),
  roster = read('card-knowledge/roster').roster,
  native = read('card-knowledge/native-metadata'),
  dictionary = read('card-knowledge/search-dictionary'),
  legal = read('card-knowledge/format-legality'),
  catalog = read('deck-builder/catalog');
const cat = new Map(catalog.map((x) => [x.id, x]));
const hat = (c) =>
  Boolean(
    legal.playable[c.id]?.includes('hat') &&
      legal.maxCopies[c.id]?.hat > 0 &&
      !/Pendulum|Link|Skill Card|Token/i.test(c.type),
  );
const names = (v) => (v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const member = (codes, requested) =>
  codes.some(
    (code) =>
      (code & 4095) === (requested & 4095) && (code & 61440 & requested) === (requested & 61440),
  );
const nativeCodes = (c) => native.entries[c.id]?.[2]?.[11] ?? [];
const allSets = Object.entries(dictionary.sets).map(([k, v]) => [Number(k), v]);
const hist = {};
const examples = {};
const add = (k, id) => {
  hist[k] = (hist[k] ?? 0) + 1;
  const list = (examples[k] ??= []);
  if (list.length < 10) list.push(id);
};
assert.equal(new Set(entries.map((c) => c.id)).size, entries.length);
assert.equal(cat.size, entries.length);
assert.equal(Object.keys(roster).length, entries.length);
const sources = process.argv.includes('--local') ? metadataSourceRows() : null;
const sourceRows = sources ? [sources.en, sources.base, sources.mod] : null;
const perLabel = new Map(),
  families = new Map(
    allSets.map(([k, v]) => [k, { label: v[0], total: 0, hat: 0, ids: new Set() }]),
  );
for (const c of entries) {
  assert.ok(cat.has(c.id) && roster[c.id], String(c.id));
  for (const field of ['name', 'type', 'race', 'attribute', 'archetype', 'level', 'atk', 'def']) {
    if (cat.get(c.id)[field] !== undefined && cat.get(c.id)[field] !== c[field])
      add('searchCatalogFieldMismatch:' + field, c.id);
  }
  if (sourceRows) {
    const key = sourceRows
      .map((m) => {
        const r = m.get(c.id);
        return r && nameMatches(c.id, c.name, r.name) ? 1 : 0;
      })
      .join('');
    add('source:' + key, c.id);
  }
  const row = native.entries[c.id],
    actual = row?.[2]?.[11],
    isHat = hat(c);
  add('total', c.id);
  if (isHat) add('hat', c.id);
  if (!row?.[2]) {
    add('missingNativeFacts', c.id);
    if (isHat) add('missingHatNativeFacts', c.id);
  } else {
    if (row[2][0]) {
      add('nativeAliases', c.id);
      if (isHat) add('hatNativeAliases', c.id);
    }
    if (row[4]) add('crossSourceConflict', c.id);
    if (
      JSON.stringify([...actual].sort((a, b) => a - b)) !==
      JSON.stringify([...(cat.get(c.id).setcodes ?? [])].sort((a, b) => a - b))
    ) {
      add('catalogSetcodeDiff', c.id);
      if (isHat) add('hatCatalogSetcodeDiff', c.id);
    }
  }
  if (c.archetype && !actual?.length) add('primaryWithoutNativeSet', c.id);
  if (!c.archetype && actual?.length) add('nativeSetWithoutPrimary', c.id);
  if (!dictionary.italian[c.id]) add('noDifferentItalianName', c.id);
  if (c.archetype) {
    const g = perLabel.get(c.archetype) ?? { primary: 0, primaryHat: 0 };
    g.primary++;
    g.primaryHat += +isHat;
    perLabel.set(c.archetype, g);
  }
  for (const k of families.keys())
    if (member(nativeCodes(c), k)) {
      const f = families.get(k);
      f.total++;
      f.hat += +isHat;
      f.ids.add(c.id);
    }
}
const omissions = [];
for (const [label, p] of perLabel) {
  const codes = allSets.filter(([k, v]) => names(v[0]) === names(label)).map(([k]) => k);
  if (!codes.length) continue;
  const nativeIds = new Set(codes.flatMap((k) => [...families.get(k).ids]));
  const nativeHat = entries.filter((c) => hat(c) && nativeIds.has(c.id));
  const missed = nativeHat.filter((c) => c.archetype !== label);
  const primaryOnly = entries.filter(
    (c) => hat(c) && c.archetype === label && !nativeIds.has(c.id),
  );
  if (missed.length || primaryOnly.length)
    omissions.push({
      label,
      ...p,
      code: codes,
      nativeHat: nativeHat.length,
      omitted: missed.length,
      primaryOnly: primaryOnly.length,
      examples: missed.slice(0, 5).map((c) => c.name),
    });
}
const eyesPrimary = entries.filter((c) => c.archetype === '-Eyes Dragon');
const eyesPattern = entries.filter((c) => hat(c) && /-eyes(?: [a-z]+)* dragon/i.test(c.name));
assert.equal(eyesPrimary.length, 15);
assert.ok(eyesPrimary.every((c) => !hat(c)));
assert.equal(eyesPattern.length, 19);
assert.ok(eyesPattern.some((c) => c.id === 39765958 || c.name === 'Azure-Eyes Silver Dragon'));
assert.ok(!allSets.some(([k, v]) => names(v[0]) === 'eyesdragon'));
const familyTests = [
  [59, 7],
  [153, 1],
  [221, 5],
  [4219, 5],
  [12411, 2],
];
for (const [k, count] of familyTests) assert.equal(families.get(k).hat, count);
assert.ok(!member([4219], 12411));
assert.ok(member([12411], 4219));
assert.equal(hist.hat, 6083);
assert.equal(hist.missingHatNativeFacts, 1);
assert.deepEqual(examples.missingHatNativeFacts, [81480461]);
if (sources) {
  assert.equal(sources.en.get(81480460)?.name, 'Barrel Dragon');
  assert.ok(!sources.en.has(81480461));
}
console.log(
  JSON.stringify(
    {
      hist,
      examples,
      sourceRows: sources
        ? Object.fromEntries(Object.entries(sources).map(([k, v]) => [k, v.size]))
        : null,
      eyes: {
        primaryTotal: eyesPrimary.length,
        primaryHat: eyesPrimary.filter(hat).length,
        namePatternHat: eyesPattern.map((x) => [x.id, x.name]),
        families: familyTests.map(([k]) => {
          const { label, total, hat } = families.get(k);
          return { k, label, total, hat };
        }),
      },
      omissionLabelCount: omissions.filter((x) => x.omitted).length,
      omittedMemberships: omissions.reduce((n, x) => n + x.omitted, 0),
      omissions: omissions.sort((a, b) => b.omitted - a.omitted),
    },
    null,
    2,
  ),
);
