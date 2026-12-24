import { readFileSync, writeFileSync } from 'node:fs';
import { extractSummonRequirement } from '../../src/app/core/duel-lab/summon-requirements.ts';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
  json('formats.json').find((x) => x.id === 'hat').cardPoolEndDate,
);
const scripts = json('effect-scripts/scripts.json').scripts;
const index = {};
let exact = 0;
for (const [id, card] of catalog) {
  const item = scripts[id];
  if (item?.source !== 'manual' || (!card.isExtraDeck && !/Ritual|Pendulum/i.test(card.type)))
    continue;
  const req = extractSummonRequirement(item.luaSource);
  if (!req) continue;
  index[id] = req.exact
    ? [req.kind, req.count, req.level, req.race ?? '', req.attribute ?? '']
    : [req.kind];
  if (req.exact) exact++;
}
const out =
  '// Generated from existing local MDPro script registrations (HAT cutoff). Do not edit by hand.\nexport const summonIndex: Readonly<Record<number, readonly ["xyz"|"fusion"|"synchro"|"link"|"ritual"|"pendulum", number?, number?, string?, string?]>> = ' +
  JSON.stringify(index, null, 2) +
  ';\n';
writeFileSync(
  new URL('../../src/app/core/duel-lab/summon-index.generated.ts', import.meta.url),
  out,
);
console.log('Indexed procedures:', Object.keys(index).length, 'exact Xyz registrations:', exact);
