import { readFileSync, writeFileSync } from 'node:fs';
import { extractLuaEffects } from '../../src/app/core/duel-lab/effect-graph.ts';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-engine.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
  json('formats.json').find((x) => x.id === 'hat').cardPoolEndDate,
);
const scripts = json('effect-scripts/scripts.json').scripts,
  cards = {};
for (const [id] of catalog) {
  const item = scripts[id];
  if (item?.source !== 'manual') continue;
  const graph = extractLuaEffects(id, item.luaSource);
  if (graph) cards[id] = graph;
}
const output = {
  version: 1,
  source:
    'Existing MDPro Lua snapshot; structural callback evidence, not verified historical rulings',
  format: 'hat',
  pool: catalog.size,
  indexed: Object.keys(cards).length,
  cards,
};
writeFileSync(
  new URL('../../src/assets/data/effect-scripts/hat-effect-graph.json', import.meta.url),
  JSON.stringify(output),
);
console.log(
  'Indexed',
  output.indexed,
  '/',
  output.pool,
  'HAT cards, effects',
  Object.values(cards).reduce((n, c) => n + c.effects.length, 0),
);
