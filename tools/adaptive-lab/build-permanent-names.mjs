import fs from 'node:fs';
const assets = new URL('../../src/assets/data/', import.meta.url),
  read = (n) => JSON.parse(fs.readFileSync(new URL(n, assets)));
const legal = read('card-knowledge/format-legality.json'),
  aliases = {};
for (const c of read('card-knowledge/search-index.json')) {
  if (!legal.playable[c.id]?.includes('hat')) continue;
  const m =
    c.desc?.match(
      /^\s*\(?(?:This card's name is (?:always )?treated as|This card is always treated as) "([^"]+)"\s*\.?\)/i,
    ) ??
    c.desc?.match(
      /^\s*(?:This card's name is (?:always )?treated as|This card is always treated as) "([^"]+)"\s*\./i,
    );
  if (m) aliases[c.id] = m[1];
}
fs.writeFileSync(
  new URL('card-knowledge/hat-permanent-names.json', assets),
  JSON.stringify(aliases),
);
fs.writeFileSync(
  new URL('../../src/app/core/duel-lab/permanent-names.generated.ts', import.meta.url),
  '// Exact permanent names from printed HAT text; temporary name changes and archetype memberships excluded.\nexport const PERMANENT_NAMES: Readonly<Record<number,string>> = ' +
    JSON.stringify(aliases) +
    ';\n',
);
console.log(aliases);
