import { readFileSync, writeFileSync } from 'node:fs';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-engine.ts';
import { cyclicPlan } from '../../src/app/core/duel-lab/cycle-construction.ts';
import { runBatch, pairing, compare } from '../rogue-duel/benchmark.mjs';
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
const opIds = ['86929', '86526', '83776', '81727', '86532', '84122'];
const opps = opIds.map((id) => refs.find((r) => r.id === 'formatlibrary-' + id));
const goals = ['Number C5: Chaos Chimera Dragon', 'Bujinki Amaterasu'];
const report = [];
for (const n of goals) {
  const goal = [...c.values()].find((x) => x.name === n);
  const p = cyclicPlan(goal, c, profiles, refs);
  console.log(
    'PLAN',
    n,
    p.variants.map((v) => [
      v.title,
      v.metrics.score,
      v.metrics.anchorPartners,
      v.metrics.recoveryPaths,
      v.metrics.openingSupport,
      v.added.length,
    ]),
  );
  const v = p.recommendation;
  if (!v) continue;
  console.log('SELECTED', v.title, v.deck.main.map((id) => c.get(id).name).join(', '));
  const rows = [];
  for (const [i, opponent] of opps.entries()) {
    const job = validateJob({
      deck: p.reference.deck,
      opponent,
      games: 4,
      seed: 64 + i * 314159,
      goalId: goal.id,
      cpuProfile: 'rogue-goat',
      opponentCpuProfile: 'rogue-goat',
    });
    const candidate = validateJob({ ...job, deck: v.deck });
    const [a, b] = await Promise.all([runBatch(dir, job, 90000), runBatch(dir, candidate, 90000)]);
    const paired = pairing(
      { cohort: 'cycle', split: 'development', matchup: opponent.name, job, candidate },
      a,
      b,
    );
    rows.push(...paired);
    console.log('DUEL', n, opponent.name, JSON.stringify(compare(paired)));
  }
  const summary = compare(rows);
  console.log(
    'SUMMARY',
    n,
    JSON.stringify(summary),
    'goal',
    rows.filter((r) => r.baseline?.goalReached).length,
    rows.filter((r) => r.candidate?.goalReached).length,
  );
  report.push({ name: n, baseline: p.reference.deck, candidate: v, summary, rows });
}
const out = process.argv[2];
if (out) writeFileSync(out, JSON.stringify({ engine: checkEngine(dir).version, report }, null, 2));
