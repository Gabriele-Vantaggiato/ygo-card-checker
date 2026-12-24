import fs from 'node:fs';
import assert from 'node:assert/strict';
import {
  correctPrintedStats,
  PRINTED_STAT_CORRECTIONS,
} from '../card-knowledge-db/src/printed-stat-corrections.ts';
import { reconcileVerifiedSetcodes } from '../card-knowledge-db/src/reconcile-setcodes.ts';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
const path = (n) => new URL('../../src/assets/data/' + n + '.json', import.meta.url),
  read = (n) => JSON.parse(fs.readFileSync(path(n)));
const gate = read('deck-builder/catalog'),
  index = read('card-knowledge/search-index'),
  related = read('card-knowledge/related'),
  native = read('card-knowledge/native-metadata'),
  identity = read('card-knowledge/roster'),
  legality = read('card-knowledge/format-legality'),
  ban = read('banlists/hat-2014-04');
for (const [id, c] of Object.entries(PRINTED_STAT_CORRECTIONS)) {
  const f = native.entries[id][2];
  assert.equal(identity.roster[id].name, c.name);
  assert.ok(c.cid > 0);
  if (c.atk !== undefined) assert.equal(f[6], c.atk);
  if (c.def !== undefined) assert.equal(f[7], c.def);
}
const correct = (rows) => rows.map((c) => correctPrintedStats(c.id, c));
const nextGate = correct(gate),
  nextIndex = correct(index);
const relatedFacts = Object.entries(related.entries).map(([id, e]) => ({
  id: Number(id),
  name: e.name,
  setcodes: e.setcodes,
}));
const reconciled = reconcileVerifiedSetcodes(relatedFacts, native, identity);
const nextRelated = {
  ...related,
  entries: Object.fromEntries(
    reconciled.cards.map((c) => [
      c.id,
      correctPrintedStats(c.id, { ...related.entries[c.id], setcodes: c.setcodes }),
    ]),
  ),
};
const withoutStats = ({ atk, def, ...row }) => row;
assert.deepEqual(nextGate.map(withoutStats), gate.map(withoutStats));
assert.deepEqual(nextIndex.map(withoutStats), index.map(withoutStats));
assert.deepEqual(
  [...buildHatCatalog(nextGate, identity.roster, ban, legality)].map(([id, c]) => [id, c.max]),
  [...buildHatCatalog(gate, identity.roster, ban, legality)].map(([id, c]) => [id, c.max]),
);
const byId = new Map(nextIndex.map((c) => [c.id, c]));
for (const c of nextGate) {
  const i = byId.get(c.id),
    r = nextRelated.entries[c.id];
  if (PRINTED_STAT_CORRECTIONS[c.id]) {
    assert.equal(c.atk, i.atk);
    assert.equal(c.def, i.def);
    assert.equal(c.atk, r.atk);
    assert.equal(c.def, r.def);
  }
}
assert.equal(byId.get(16037007).def, 2300);
assert.deepEqual(correctPrintedStats(16037007, { name: 'Different', atk: 0, def: 0 }), {
  name: 'Different',
  atk: 0,
  def: 0,
});
if (process.argv.includes('--apply')) {
  fs.writeFileSync(path('deck-builder/catalog'), JSON.stringify(nextGate));
  fs.writeFileSync(path('card-knowledge/search-index'), JSON.stringify(nextIndex));
  fs.writeFileSync(path('card-knowledge/related'), JSON.stringify(nextRelated));
} else {
  assert.deepEqual(nextGate, gate, 'Static gate must contain verified official corrections');
  assert.deepEqual(nextIndex, index, 'Static search must contain verified official corrections');
  assert.deepEqual(
    nextRelated,
    related,
    'Static related index must contain verified sets and stats',
  );
}
console.log(
  JSON.stringify({
    cards: Object.keys(PRINTED_STAT_CORRECTIONS).length,
    printedStatsChangedInGate: gate.filter(
      (x, i) => x.atk !== nextGate[i].atk || x.def !== nextGate[i].def,
    ).length,
    printedStatsChangedInSearch: index.filter(
      (x, i) => x.atk !== nextIndex[i].atk || x.def !== nextIndex[i].def,
    ).length,
    relatedSetcodeCorrections: reconciled.changed,
    applied: process.argv.includes('--apply'),
  }),
);
