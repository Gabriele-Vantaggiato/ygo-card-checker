import fs from 'node:fs';
import path from 'node:path';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-rules.ts';
import { cyclicPlan } from '../../src/app/core/duel-lab/cycle-construction.ts';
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
const p = new Map(
    Object.entries(j('card-knowledge/semantic.json').profiles).map(([id, p]) => [+id, p]),
  ),
  refs = j('deck-roulette/hat.json').decks;
const card = (n) => {
  const f = [...c.values()].find((c) => c.name === n);
  if (!f) throw Error('Missing ' + n);
  return f.id;
};
const goal = card('Ocean Dragon Lord - Neo-Daedalus');
const x = cyclicPlan(c.get(card('A Legendary Ocean')), c, p, refs);
const base = x.reference.deck;
const better = {
  main: [
    [3, 'Warrior of Atlantis'],
    [2, 'Codarus'],
    [2, 'Levia-Dragon - Daedalus'],
    [1, 'Ocean Dragon Lord - Neo-Daedalus'],
    [2, 'Abyss Soldier'],
    [1, 'Atlantean Dragoons'],
    [2, 'Atlantean Heavy Infantry'],
    [2, 'Atlantean Marksman'],
    [1, 'Tidal, Dragon Ruler of Waterfalls'],
    [1, 'Deep Sea Diva'],
    [2, 'Mermail Abysspike'],
    [2, 'Mermail Abysslinde'],
    [1, 'Mermail Abyssmegalo'],
    [3, 'A Legendary Ocean'],
    [1, 'Terraforming'],
    [2, 'Big Wave Small Wave'],
    [2, 'Salvage'],
    [2, 'Soul Charge'],
    [1, 'Foolish Burial'],
    [1, 'Dark Hole'],
    [2, 'Forgotten Temple of the Deep'],
    [2, 'Abyss-sphere'],
    [1, 'Call of the Haunted'],
    [1, 'Surface'],
  ].flatMap(([n, s]) => Array(n).fill(card(s))),
  extra: [
    'Bahamut Shark',
    'Abyss Dweller',
    'Number 47: Nightmare Shark',
    'Mermail Abysstrite',
    'Daigusto Phoenix',
    'Gachi Gachi Gantetsu',
    'Mermail Abyssgaios',
    'Number 11: Big Eye',
    'Armades, Keeper of Boundaries',
    'Black Rose Dragon',
    'Leviair the Sea Dragon',
    'Mechquipped Angineer',
    'Ghostrick Alucard',
    'Wind-Up Zenmaines',
    'Number 17: Leviathan Dragon',
  ].map(card),
  side: [],
};
for (const d of [base, better]) {
  const errors = deckErrors(d, c);
  if (errors.length) throw Error(JSON.stringify(errors));
  if (
    d.main.filter((id) =>
      [card('Umi'), card('A Legendary Ocean'), card('Lemuria, the Forgotten City')].includes(id),
    ).length > 3
  )
    throw Error('Umi alias cap');
  if (!d.main.includes(goal) || !d.main.includes(card('Levia-Dragon - Daedalus')))
    throw Error('Missing exact summon path');
}
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  sig = () =>
    simulationFingerprint(
      policyFingerprint(),
      engineFingerprint(dir),
      effectLabelSource().fingerprint,
      engineCompatSource().fingerprint,
    ),
  signature = sig();
const all = [],
  comparisons = [],
  out = path.resolve('..', 'Umi-Neo-Daedalus-20261225-comparison.json');
console.log('START', base.main.length, base.extra.length, better.main.length, better.extra.length);
for (const [i, id] of ['86929', '70491', '83776'].entries()) {
  const opponent = refs.find((r) => r.id === 'formatlibrary-' + id),
    job = validateJob({
      deck: base,
      opponent,
      seed: 231730 + i * 111,
      games: 24,
      maxTurns: 50,
      maxDecisions: 1500,
      cpuProfile: 'rogue-goat',
      opponentCpuProfile: 'rogue-goat',
      goalId: goal,
    });
  const alt = validateJob({ ...job, deck: better });
  const [a, b] = await Promise.all([runBatch(dir, job, 180000), runBatch(dir, alt, 180000)]);
  if (sig() !== signature) throw Error('Runtime inputs changed');
  const pairs = pairing({ job, matchup: opponent.name, cohort: 'umi', split: 'holdout' }, a, b);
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
  console.log(opponent.name, JSON.stringify(summary));
  const report = (job, rows) => ({
    ...summarize(job, rows, rows.some((r) => r.result === 'missing') ? 'partial' : 'complete'),
    simulationSignature: signature,
    engineVersion: '0.2.68',
  });
  comparisons.push({
    schema: 1,
    baseline: base,
    variant: better,
    opponent,
    reports: { base: report(job, a), draft: report(alt, b) },
    summary,
  });
  fs.writeFileSync(out, JSON.stringify({ schema: 1, goal: 'Neo-Daedalus', comparisons }));
}
console.log('FINAL', JSON.stringify(compare(all)), out);
