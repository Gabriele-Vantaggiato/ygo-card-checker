import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-engine.ts';
import { cyclicPlan } from '../../src/app/core/duel-lab/cycle-construction.ts';
import { runBatch } from '../rogue-duel/benchmark.mjs';
import { validateJob, checkEngine } from '../rogue-duel/common.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE;
if (!dir) throw Error('ROGUE_DUEL_ENGINE required');
const j = (p) =>
  JSON.parse(readFileSync(new URL('../../src/assets/data/' + p + '.json', import.meta.url)));
const c = buildHatCatalog(
  j('deck-builder/catalog'),
  j('card-knowledge/roster').roster,
  j('banlists/hat-2014-04'),
  j('card-knowledge/format-legality'),
);
const profiles = new Map(
  Object.entries(j('card-knowledge/semantic').profiles).map(([k, v]) => [+k, v]),
);
const refs = j('deck-roulette/hat').decks.filter((d) => !deckErrors(d, c).length);
const g = c.get(69757518);
const deck = cyclicPlan(g, c, profiles, refs).recommendation.deck;
const opening = [65367484, 82293134, 45950291, 81439173, 54447022, 60316373];
const opponent = refs.find((r) => r.id === 'formatlibrary-86929');
const job = validateJob({
  deck,
  opponent,
  seed: 64,
  goalId: g.id,
  goalPolicy: true,
  cpuProfile: 'hat-v1',
  opponentCpuProfile: 'rogue-goat',
  training: { seat: 0, opening },
});
const [row] = await runBatch(dir, job, 90000);
console.log(JSON.stringify({ version: checkEngine(dir).version, opening, row }));
assert.equal(row.openingMatch, true);
assert.equal(row.goalReached, true);
assert.equal(row.goalTurn, 1);
