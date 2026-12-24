import fs from 'node:fs';
import assert from 'node:assert/strict';
import { reconcileVerifiedSetcodes } from '../card-knowledge-db/src/reconcile-setcodes.ts';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const path = (n) => new URL('../../src/assets/data/' + n + '.json', import.meta.url);
const read = (n) => JSON.parse(fs.readFileSync(path(n)));
const gate = read('deck-builder/catalog'),
  native = read('card-knowledge/native-metadata'),
  identity = read('card-knowledge/roster'),
  ban = read('banlists/hat-2014-04'),
  legal = read('card-knowledge/format-legality');
const result = reconcileVerifiedSetcodes(gate, native, identity);
const nonSets = ({ setcodes, ...r }) => r;
assert.deepEqual(result.cards.map(nonSets), gate.map(nonSets), 'all non-setcode fields stable');
const old = buildHatCatalog(gate, identity.roster, ban, legal),
  newHat = buildHatCatalog(result.cards, identity.roster, ban, legal);
assert.deepEqual(
  [...old].map(([id, c]) => [id, c.max]),
  [...newHat].map(([id, c]) => [id, c.max]),
);
assert.equal(newHat.size, 6083);
assert.equal(reconcileVerifiedSetcodes(result.cards, native, identity).changed, 0);
assert.deepEqual(
  reconcileVerifiedSetcodes(
    [{ id: 1, name: 'A', setcodes: [7] }],
    { version: 1, entries: { 1: [1, 1, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, []]] } },
    { roster: { 1: { name: 'A' } } },
  ).cards[0].setcodes,
  [],
);
assert.deepEqual(
  reconcileVerifiedSetcodes(
    [{ id: 1, name: 'A', setcodes: [7] }],
    { version: 1, entries: { 1: [1, 1, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, [8]]] } },
    { roster: { 1: { name: 'B' } } },
  ).cards[0].setcodes,
  [7],
);
if (process.argv.includes('--apply'))
  fs.writeFileSync(path('deck-builder/catalog'), JSON.stringify(result.cards));
else assert.equal(result.changed, 0, 'Static catalog setcodes must match verified native metadata');
console.log(
  JSON.stringify({
    total: result.cards.length,
    verified: result.verified,
    changed: result.changed,
    retained: result.retained,
    hat: newHat.size,
    applied: process.argv.includes('--apply'),
  }),
);
