import fs from 'node:fs';
import path from 'node:path';
import { buildHatCatalog, deckErrors, editDeck } from '../../src/app/core/duel-lab/deck-rules.ts';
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
    fs.readFileSync(path.resolve('..', 'Umi-Shark-Lemuria-v1-comparison.json')),
  ),
  base = prior.comparisons[0].baseline;
let d = { main: [...base.main], extra: [...base.extra], side: [] };
const pairs = [
  ['Mermaid Shark', 'Nimble Angler'],
  ['Shark Stickers', 'Nimble Angler'],
  ['Cyber Shark', 'Nimble Sunfish'],
  ['Gazer Shark', 'Nimble Sunfish'],
  ['Moray of Greed', 'Nimble Sunfish'],
  ['Forgotten Temple of the Deep', 'Deep Sea Diva'],
  ['Terraforming', 'Atlantean Heavy Infantry'],
  ['Call of the Haunted', 'Mermail Abysspike'],
];
for (const [cut, add] of pairs) {
  const next = editDeck(d, 'main', card(add), card(cut), c);
  if (!next) throw Error(cut + ' -> ' + add);
  next.main = [...d.main];
  next.main[next.main.lastIndexOf(card(cut))] = card(add);
  d = next;
}
if (deckErrors(d, c).length) throw Error(JSON.stringify(deckErrors(d, c)));
const encode = (ids) => {
  const b = Buffer.alloc(ids.length * 4);
  ids.forEach((id, i) => b.writeUInt32LE(id, i * 4));
  return b.toString('base64');
};
const ydke = 'ydke://' + [d.main, d.extra, d.side].map(encode).join('!') + '!';
console.log('DECK', ydke);
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  sig = simulationFingerprint(
    policyFingerprint(),
    engineFingerprint(dir),
    effectLabelSource().fingerprint,
    engineCompatSource().fingerprint,
  );
const out = path.resolve('..', 'Umi-Shark-Lemuria-v2-comparison.json'),
  all = [],
  comparisons = [];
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
      { job, matchup: a.opponent.name, cohort: 'shark', split: 'development' },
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
