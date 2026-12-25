import fs from 'node:fs';
import path from 'node:path';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-rules.ts';
import { cyclicPlan } from '../../src/app/core/duel-lab/cycle-construction.ts';
import { batchLearning } from '../../src/app/core/duel-lab/duel-learning.ts';
import { defaultEngine, validateJob, summarize } from '../rogue-duel/common.mjs';
import { runBatch, pairing, compare } from '../rogue-duel/benchmark.mjs';
import {
  policyFingerprint,
  engineFingerprint,
  simulationFingerprint,
} from '../rogue-duel/simulation-fingerprint.mjs';
import { effectLabelSource } from '../rogue-duel/effect-labels.mjs';
import { engineCompatSource } from '../rogue-duel/engine-compat.mjs';
const json = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const c = buildHatCatalog(
  json('deck-builder/catalog.json'),
  json('card-knowledge/roster.json').roster,
  json('banlists/hat-2014-04.json'),
  json('card-knowledge/format-legality.json'),
);
const p = new Map(
    Object.entries(json('card-knowledge/semantic.json').profiles).map(([id, p]) => [+id, p]),
  ),
  refs = json('deck-roulette/hat.json').decks;
const goal = [...c.values()].find((c) => c.name === 'Desert Twister');
const plan = cyclicPlan(goal, c, p, refs);
const routes = [
  { name: plan.reference.referenceName, deck: plan.reference.deck },
  ...plan.variants.map((v) => ({ name: v.title, deck: v.deck })),
];
if (routes.length < 2 || routes.some((r) => deckErrors(r.deck, c).length))
  throw Error('Expected at least two legal routes');
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  engine = engineFingerprint(dir),
  policy = policyFingerprint();
const signature = () =>
  simulationFingerprint(
    policyFingerprint(),
    engineFingerprint(dir),
    effectLabelSource().fingerprint,
    engineCompatSource().fingerprint,
  );
const sig = signature(),
  out = path.resolve('..', 'Desert-Twister-20261225-comparison.json');
const profile = 'rogue-goat',
  cohorts = ['86929', '70491', '83776'],
  comparisons = [],
  allRows = [];
console.log(
  'START',
  goal.id,
  JSON.stringify(
    routes.map((r) => ({
      name: r.name,
      main: r.deck.main.length,
      extra: r.deck.extra.length,
      wind: r.deck.main.filter((id) => c.get(id).attribute === 'WIND').length,
      earth: r.deck.main.filter((id) => c.get(id).attribute === 'EARTH').length,
      deck: r.deck.main.map((id) => c.get(id).name),
    })),
  ),
  out,
);
const n = 100,
  chunk = 20;
for (const [i, id] of cohorts.entries()) {
  const opponent = refs.find((r) => r.id === 'formatlibrary-' + id);
  const jobs = routes.map((r) =>
    validateJob({
      deck: r.deck,
      opponent,
      seed: (173001 + i * 77) >>> 0,
      games: n,
      maxTurns: 50,
      maxDecisions: 1500,
      cpuProfile: profile,
      opponentCpuProfile: profile,
      goalId: goal.id,
    }),
  );
  const rows = routes.map(() => []);
  for (let offset = 0; offset < n; offset += chunk) {
    const cur = await Promise.all(
      jobs.map((j) =>
        runBatch(
          dir,
          validateJob({
            ...j,
            games: chunk,
            seed: (j.seed + Math.imul(offset / 2, 0x9e3779b9)) >>> 0,
          }),
          180000,
        ),
      ),
    );
    for (let k = 0; k < rows.length; k++) rows[k].push(...cur[k]);
    console.log(
      'PROGRESS',
      opponent.name,
      offset + chunk,
      JSON.stringify(
        rows.map((r) => ({
          W: r.filter((x) => x.result === 'win').length,
          L: r.filter((x) => x.result === 'loss').length,
          F: r.filter(
            (x) => x.result === 'failed' || x.result === 'missing' || x.result === 'capped',
          ).length,
          goal: r.filter((x) => x.goalReached && ['win', 'loss', 'draw'].includes(x.result)).length,
        })),
      ),
    );
  }
  if (signature() !== sig) throw Error('Runtime changed; invalidated');
  const reports = rows.map((r, j) => ({
    ...summarize(jobs[j], r, r.some((x) => x.result === 'missing') ? 'partial' : 'complete'),
    simulationSignature: sig,
    engineVersion: '0.2.68',
  }));
  for (let k = 1; k < rows.length; k++) {
    const data = pairing(
      { job: jobs[0], matchup: opponent.name, cohort: 'twister', split: 'holdout' },
      rows[0],
      rows[k],
    );
    allRows.push(...data);
    const completed = data.filter(
      (x) =>
        ['win', 'loss', 'draw'].includes(x.baseline?.result) &&
        ['win', 'loss', 'draw'].includes(x.candidate?.result),
    );
    const summary = {
      ...compare(data),
      goalBase: completed.filter((x) => x.baseline.goalReached).length,
      goalCandidate: completed.filter((x) => x.candidate.goalReached).length,
      learnBase: batchLearning(routes[0].deck, opponent, reports[0]).length,
      learnCandidate: batchLearning(routes[k].deck, opponent, reports[k]).length,
    };
    console.log('MATCHUP', opponent.name, routes[k].name, JSON.stringify(summary));
    comparisons.push({
      schema: 1,
      baseline: routes[0].deck,
      variant: routes[k].deck,
      opponent,
      reports: { base: reports[0], draft: reports[k] },
      summary,
      names: [routes[0].name, routes[k].name],
    });
  }
  fs.writeFileSync(out, JSON.stringify({ schema: 1, goal: goal.name, comparisons }));
}
console.log('FINAL', JSON.stringify(compare(allRows)), out);
