import fs from 'node:fs';
import path from 'node:path';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-rules.ts';
import { defaultEngine, validateJob, summarize } from '../rogue-duel/common.mjs';
import { runBatch, pairing, compare } from '../rogue-duel/benchmark.mjs';
import {
  policyFingerprint,
  engineFingerprint,
  simulationFingerprint,
} from '../rogue-duel/simulation-fingerprint.mjs';
import { effectLabelSource } from '../rogue-duel/effect-labels.mjs';
import { engineCompatSource } from '../rogue-duel/engine-compat.mjs';
const j = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p, import.meta.url)));
const c = buildHatCatalog(
  j('deck-builder/catalog.json'),
  j('card-knowledge/roster.json').roster,
  j('banlists/hat-2014-04.json'),
  j('card-knowledge/format-legality.json'),
);
const card = (n) => {
  const f = [...c.values()].find((c) => c.name === n);
  if (!f) throw Error('Missing ' + n);
  return f.id;
};
const prior = JSON.parse(
    fs.readFileSync(path.resolve('..', 'Umi-Neo-Daedalus-20261225-comparison.json')),
  ),
  base = prior.comparisons[0].baseline;
const d = {
  main: [...base.main],
  extra: [
    'Number 47: Nightmare Shark',
    'Leviair the Sea Dragon',
    'Wind-Up Zenmaines',
    'Bahamut Shark',
    'Abyss Dweller',
    'Number 101: Silent Honor ARK',
    'Photon Strike Bounzer',
    'Gauntlet Launcher',
    'Number 25: Force Focus',
    'Mermail Abyssgaios',
    'Number 11: Big Eye',
    'Mecha Phantom Beast Dracossack',
    'Number 73: Abyss Splash',
    'Gachi Gachi Gantetsu',
    'Mermail Abysstrite',
  ].map(card),
  side: [],
};
d.main[d.main.indexOf(card('A Legendary Ocean'))] = card('Lemuria, the Forgotten City');
const errors = deckErrors(d, c);
if (errors.length) throw Error(JSON.stringify(errors));
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  sig = simulationFingerprint(
    policyFingerprint(),
    engineFingerprint(dir),
    effectLabelSource().fingerprint,
    engineCompatSource().fingerprint,
  );
const out = path.resolve('..', 'Umi-Lemuria-20261225-comparison.json'),
  all = [],
  comparisons = [];
console.log('START Lemuria package', d.main.length, d.extra.length);
for (const a of prior.comparisons) {
  const old = a.reports.base;
  if (old.simulationSignature !== sig) throw Error('Engine changed');
  const job = validateJob({
    deck: d,
    opponent: a.opponent,
    seed: old.seed,
    games: old.games,
    maxTurns: old.maxTurns,
    maxDecisions: old.maxDecisions,
    cpuProfile: old.cpuProfile,
    opponentCpuProfile: old.opponentCpuProfile,
    goalId: old.goalId,
  });
  const b = await runBatch(dir, job, 180000),
    pairs = pairing(
      { job, matchup: a.opponent.name, cohort: 'lemuria', split: 'holdout' },
      old.results,
      b,
    );
  all.push(...pairs);
  const complete = pairs.filter(
    (r) =>
      ['win', 'loss', 'draw'].includes(r.baseline?.result) &&
      ['win', 'loss', 'draw'].includes(r.candidate?.result),
  );
  const summary = {
    ...compare(pairs),
    bossBase: complete.filter((r) => r.baseline.goalReached).length,
    bossCandidate: complete.filter((r) => r.candidate.goalReached).length,
  };
  console.log(a.opponent.name, JSON.stringify(summary));
  comparisons.push({
    schema: 1,
    baseline: base,
    variant: d,
    opponent: a.opponent,
    reports: {
      base: old,
      draft: {
        ...summarize(job, b, b.some((r) => r.result === 'missing') ? 'partial' : 'complete'),
        simulationSignature: sig,
        engineVersion: '0.2.68',
      },
    },
    summary,
  });
  fs.writeFileSync(out, JSON.stringify({ schema: 1, goal: 'Neo-Daedalus', comparisons }));
}
console.log('FINAL', JSON.stringify(compare(all)), out);
