import { readFileSync, writeFileSync } from 'node:fs';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const json = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const catalog = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const expensiveHandOperations = new Set();
// Hand-consuming operation that needs several other cards is an explicit
// friction warning, regardless of whether PSCT calls it cost or effect.
// Conservative abstention only; no claim that these cards are unplayable.
const costly =
  /\b(?:shuffle|return|discard|send|banish|reveal)\s+(?:exactly\s+|up to\s+)?(?:[2-9]|two|three|four|five|six|seven|eight|nine)\s+[^.;:\r\n]{1,100}\b(?:from|in)\s+(?:your\s+)?hand\b/i;
for (const card of json('card-knowledge/search-index.json')) {
  if (catalog.has(card.id) && costly.test(String(card.desc ?? '')))
    expensiveHandOperations.add(card.id);
}
const result = [...expensiveHandOperations].sort((a, b) => a - b);
writeFileSync(
  new URL('../../src/app/core/duel-lab/deck-fit-friction.generated.ts', import.meta.url),
  '// Derived from the checked HAT text index. No source effect text.\n' +
    'export const HIGH_HAND_FRICTION = new Set<number>(' +
    JSON.stringify(result) +
    ');\n',
);
console.log('Indexed multi-resource hand operations', result.length);
