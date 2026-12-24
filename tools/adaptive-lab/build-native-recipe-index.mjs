import { readFileSync, writeFileSync } from 'node:fs';
import { extractNativeRecipe } from '../../src/app/core/duel-lab/native-recipes.ts';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const scripts = json('effect-scripts/scripts.json').scripts,
  index = {};
for (const [id, c] of catalog) {
  if (!c.isExtraDeck || !/Fusion|Synchro/i.test(c.type) || scripts[id]?.source !== 'manual')
    continue;
  const r = extractNativeRecipe(scripts[id].luaSource);
  if (r) index[id] = r;
}
writeFileSync(
  new URL('../../src/app/core/duel-lab/native-recipe-index.generated.ts', import.meta.url),
  '// Generated literal procedure facts from local MDPro HAT scripts. No Lua executed or included.\nimport type { NativeRecipe } from "./native-recipes";\nexport const nativeRecipeIndex: Readonly<Record<number, NativeRecipe>> = ' +
    JSON.stringify(index, null, 2) +
    ';\n',
);
console.log(
  'Native recipes indexed',
  Object.values(index).reduce((a, r) => ((a[r.kind] = (a[r.kind] ?? 0) + 1), a), {}),
);
