import fs from 'node:fs';
import path from 'node:path';
import { metadataSourceRows, nameMatches } from '../rogue-duel/card-metadata.mjs';
const locales = process.env.YGOCC_MDPRO_LOCALES || String.raw`C:\Games\MDPro4\Data\locales`;
const read = (lang) => {
  const f = path.join(locales, lang, 'strings.conf');
  const result = {};
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = /^!setname\s+(0x[0-9a-f]+)\s+(.+?)\s*(?:\s+#.*)?$/i.exec(line);
    if (m) {
      const id = Number.parseInt(m[1], 16);
      if (id > 0 && id <= 65535) result[id] = m[2].trim();
    }
  }
  return result;
};
const en = read('en-US'),
  it = read('it-IT');
const sources = metadataSourceRows();
const italian = {};
for (const [id, card] of sources.catalog) {
  const a = sources.en.get(id),
    b = sources.it.get(id);
  if (a && b && nameMatches(id, card.name, a.name) && b.name && b.name !== card.name)
    italian[id] = b.name;
}
const native = JSON.parse(
  fs.readFileSync(
    new URL('../../src/assets/data/card-knowledge/native-metadata.json', import.meta.url),
    'utf8',
  ),
);
const actual = new Set(Object.values(native.entries).flatMap((x) => x[2]?.[11] ?? []));
const used = new Set([...actual, ...[...actual].map((x) => x & 0xfff)]);
const sets = {};
for (const code of [...used].sort((a, b) => a - b))
  if (en[code] || it[code]) sets[code] = [en[code] ?? null, it[code] ?? null];
const out = {
  version: 1,
  source: 'MDPro4 strings.conf and exact-ID verified names',
  sets,
  italian,
};
fs.writeFileSync(
  new URL('../../src/assets/data/card-knowledge/search-dictionary.json', import.meta.url),
  JSON.stringify(out),
);
console.log(
  'Verified Italian names',
  Object.keys(italian).length,
  'Set code names',
  Object.keys(sets).length,
  'Stored code facts',
  actual.size,
);
