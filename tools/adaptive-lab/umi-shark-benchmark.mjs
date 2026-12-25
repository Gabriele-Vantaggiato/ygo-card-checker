import fs from 'node:fs';
import path from 'node:path';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-rules.ts';
import { defaultEngine, validateJob, summarize } from '../rogue-duel/common.mjs';
import { runBatch } from '../rogue-duel/benchmark.mjs';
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
const main = [
  [3, 'Hammer Shark'],
  [2, 'Mermaid Shark'],
  [2, 'Shark Stickers'],
  [2, 'Cyber Shark'],
  [1, 'Mecha Sea Dragon Plesion'],
  [1, 'Dragon Ice'],
  [2, 'Gazer Shark'],
  [2, 'Abyss Soldier'],
  [2, 'Levia-Dragon - Daedalus'],
  [1, 'Ocean Dragon Lord - Neo-Daedalus'],
  [1, 'Tidal, Dragon Ruler of Waterfalls'],
  [1, 'Atlantean Dragoons'],
  [1, 'Atlantean Marksman'],
  [1, 'Mermail Abysspike'],
  [2, 'Codarus'],
  [2, 'Lemuria, the Forgotten City'],
  [1, 'A Legendary Ocean'],
  [2, 'Terraforming'],
  [2, 'Big Wave Small Wave'],
  [2, 'Salvage'],
  [2, 'Soul Charge'],
  [1, 'Foolish Burial'],
  [2, 'Forgotten Temple of the Deep'],
  [1, 'Call of the Haunted'],
  [1, 'Moray of Greed'],
];
const extra = [
  'Bahamut Shark',
  'Number 47: Nightmare Shark',
  'Mermail Abysstrite',
  'Abyss Dweller',
  'Number 73: Abyss Splash',
  'Number C73: Abyss Supra Splash',
  'Number 11: Big Eye',
  'Mermail Abyssgaios',
  'Photon Strike Bounzer',
  'Gauntlet Launcher',
  'Gachi Gachi Gantetsu',
  'Daigusto Phoenix',
  'Leviair the Sea Dragon',
  'Shark Fortress',
  'Number 101: Silent Honor ARK',
];
const d = {
  main: main.flatMap(([n, s]) => Array(n).fill(card(s))),
  extra: extra.map(card),
  side: [],
};
const refs = j('deck-roulette/hat.json').decks,
  goal = card('Ocean Dragon Lord - Neo-Daedalus');
if (deckErrors(d, c).length || d.main.length !== 40 || d.extra.length !== 15)
  throw Error('Invalid: ' + JSON.stringify(deckErrors(d, c)));
const encode = (ids) => {
  const b = Buffer.alloc(ids.length * 4);
  ids.forEach((id, i) => b.writeUInt32LE(id, i * 4));
  return b.toString('base64');
};
const ydke = 'ydke://' + [d.main, d.extra, d.side].map(encode).join('!') + '!';
console.log(
  'DECK',
  JSON.stringify({
    name: 'Umi Shark · Lemuria v1',
    main: d.main.length,
    extra: d.extra.length,
    ydke,
  }),
);
fs.writeFileSync(
  path.resolve('..', 'Umi-Shark-Lemuria-v1.ydk'),
  '#main\n' + d.main.join('\n') + '\n#extra\n' + d.extra.join('\n') + '\n!side\n',
);
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  sig = simulationFingerprint(
    policyFingerprint(),
    engineFingerprint(dir),
    effectLabelSource().fingerprint,
    engineCompatSource().fingerprint,
  ),
  reports = [];
for (const [i, id] of ['86929', '70491', '83776'].entries()) {
  const opponent = refs.find((r) => r.id === 'formatlibrary-' + id),
    job = validateJob({
      deck: d,
      opponent,
      seed: 271700 + i * 111,
      games: 8,
      maxTurns: 50,
      maxDecisions: 1500,
      cpuProfile: 'rogue-goat',
      opponentCpuProfile: 'rogue-goat',
      goalId: goal,
    }),
    rows = await runBatch(dir, job, 120000),
    r = {
      ...summarize(job, rows, rows.some((x) => x.result === 'missing') ? 'partial' : 'complete'),
      simulationSignature: sig,
      engineVersion: '0.2.68',
    };
  console.log(
    opponent.name,
    'wins',
    r.wins,
    'played',
    r.played,
    'boss',
    r.goalReached,
    'failed',
    r.failed,
    'capped',
    r.capped,
    rows
      .filter((x) => x.result === 'failed')
      .map((x) => x.error)
      .slice(0, 1),
  );
  reports.push({ schema: 1, baseline: d, variant: d, opponent, reports: { base: r, draft: r } });
}
fs.writeFileSync(
  path.resolve('..', 'Umi-Shark-Lemuria-v1-comparison.json'),
  JSON.stringify({ schema: 1, goal: 'Neo-Daedalus', comparisons: reports }),
);
