import fs from 'node:fs';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
import { identifySummonRoutes } from '../../src/app/core/duel-lab/route-evidence.ts';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p + '.json', import.meta.url)));
const c = buildHatCatalog(
  json('deck-builder/catalog'),
  json('card-knowledge/roster').roster,
  json('banlists/hat-2014-04'),
  json('card-knowledge/format-legality'),
);
const graph = json('effect-scripts/hat-effect-graph').cards;
const facts = {};
for (const card of json('card-knowledge/search-index')) {
  if (!c.has(card.id)) continue;
  const f = identifySummonRoutes(card.desc, graph[card.id]?.effects ?? []);
  if (Object.keys(f).length) facts[card.id] = f;
}
fs.writeFileSync(
  new URL('../../src/app/core/duel-lab/summon-route-facts.generated.ts', import.meta.url),
  '// Generated from HAT printed conditions and indexed Lua structure; no raw script or card text.\nimport type {SummonRouteFacts} from "./route-evidence";\nexport const SUMMON_ROUTE_FACTS: Readonly<Record<number,SummonRouteFacts>>=' +
    JSON.stringify(facts) +
    ';\n',
);
console.log(
  'Route facts',
  Object.keys(facts).length,
  'self summon',
  Object.values(facts).filter((f) => f.self).length,
  'provider',
  Object.values(facts).filter((f) => f.tribute).length,
);
for (const [id, f] of Object.entries(facts).filter(
  ([id, f]) => f.self || f.tribute || f.deniesSet || f.requiresSpellSet || f.deniesSummon,
))
  console.log(c.get(+id)?.name, JSON.stringify(f));
