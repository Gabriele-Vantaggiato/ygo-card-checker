import fs from 'node:fs';
import { buildHatCatalog, deckErrors } from '../../src/app/core/duel-lab/deck-engine.ts';
import { runBatch, pairing, compare } from '../rogue-duel/benchmark.mjs';
import { validateJob } from '../rogue-duel/common.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE;
if (!dir || process.env.YGOCC_HAT_ENGINE_COMPAT !== 'on')
  throw Error('Verified compatible runtime required');
const input = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const j = (p) =>
  JSON.parse(fs.readFileSync(new URL('../../src/assets/data/' + p + '.json', import.meta.url)));
const catalog = buildHatCatalog(
  j('deck-builder/catalog'),
  j('card-knowledge/roster').roster,
  j('banlists/hat-2014-04'),
  j('card-knowledge/format-legality'),
);
const refs = j('deck-roulette/hat').decks.filter((d) => !deckErrors(d, catalog).length);
const id = (n) => {
  const c = [...catalog.values()].find((c) => c.name === n);
  if (!c) throw Error('not HAT: ' + n);
  return c.id;
};
const base = input.variant,
  goalId = id('The Last Warrior from Another Planet');
if (deckErrors(base, catalog).length || !base.extra.includes(goalId))
  throw Error('Invalid baseline');
function swap(cuts, adds) {
  if (cuts.length !== adds.length) throw Error('unequal swaps');
  const d = { main: [...base.main], extra: [...base.extra], side: [...base.side] };
  for (let i = 0; i < cuts.length; i++) {
    const k = d.main.lastIndexOf(id(cuts[i]));
    if (k < 0) throw Error('missing ' + cuts[i]);
    d.main[k] = id(adds[i]);
  }
  if (deckErrors(d, catalog).length) throw Error(deckErrors(d, catalog).join(','));
  return d;
}
const configs = [
  {
    name: 'Protection',
    cuts: ['Fusion Recovery', 'Fusion Recovery'],
    adds: ['Dark Bribe', 'Dark Bribe'],
  },
  {
    name: 'Earth route',
    cuts: ['E - Emergency Call', 'E - Emergency Call', 'Fusion Recovery', 'Miracle Fusion'],
    adds: [
      'The Earth - Hex-Sealed Fusion',
      'The Earth - Hex-Sealed Fusion',
      'Forbidden Lance',
      'Forbidden Lance',
    ],
  },
  {
    name: 'Fusion Gate lock',
    cuts: ['E - Emergency Call', 'E - Emergency Call', 'Fusion Recovery', 'Fusion Recovery'],
    adds: ['Fusion Gate', 'Fusion Gate', 'Dark Bribe', 'Dark Bribe'],
  },
].map((x) => ({ ...x, deck: swap(x.cuts, x.adds) }));
const foes = [
  input.opponent,
  ...['86929', '83776', '81727', '86532', '84122'].map((id) =>
    refs.find((r) => r.id === 'formatlibrary-' + id),
  ),
];
const profile = input.reports.draft.cpuProfile;
const records = [];
const results = new Map();
const games = 8;
function valid(rows) {
  return rows.filter((r) => ['win', 'loss', 'draw'].includes(r?.result));
}
async function run(deck, foe, seed, label) {
  const job = validateJob({
    deck,
    opponent: foe,
    seed,
    games,
    cpuProfile: profile,
    opponentCpuProfile: 'rogue-goat',
    goalId,
    goalPolicy: false,
  });
  const rows = await runBatch(dir, job, 120000);
  const played = valid(rows);
  console.log(
    'RUN',
    label,
    foe.name,
    played.length,
    played.filter((r) => r.result === 'win').length,
    'boss',
    played.filter((r) => r.goalReached).length,
  );
  records.push({ label, foe: foe.name, seed, rows });
  return { rows, job };
}
function summary(pairs) {
  const stats = compare(pairs);
  const validPairs = pairs.filter((r) => valid([r.baseline]).length && valid([r.candidate]).length);
  const goals = (arm) => validPairs.filter((r) => r[arm].goalReached).length;
  return {
    ...stats,
    bossBase: goals('baseline'),
    bossVariant: goals('candidate'),
    expected: pairs.length,
  };
}
for (const [i, foe] of foes.slice(0, 3).entries()) {
  const seed = 219453 + i * 314159;
  const a = await run(base, foe, seed, 'Original');
  for (const config of configs) {
    const b = await run(config.deck, foe, seed, config.name);
    const p = pairing(
      {
        cohort: 'last-warrior',
        split: 'discovery',
        matchup: foe.name,
        job: a.job,
        candidate: b.job,
      },
      a.rows,
      b.rows,
    );
    results.set(config.name, [...(results.get(config.name) || []), ...p]);
  }
}
const discovery = configs.map((c) => ({ name: c.name, ...summary(results.get(c.name)) }));
console.log('DISCOVERY', JSON.stringify(discovery));
const winner = discovery
  .filter((r) => r.pairedComplete === r.expected && r.delta > 0)
  .sort((a, b) => b.delta - a.delta || b.bossVariant - a.bossVariant)[0];
let holdout = null;
if (winner) {
  const cfg = configs.find((c) => c.name === winner.name),
    pairs = [];
  for (const [i, foe] of foes.slice(3).entries()) {
    const seed = 612109 + i * 314159;
    const a = await run(base, foe, seed, 'Original');
    const b = await run(cfg.deck, foe, seed, cfg.name);
    pairs.push(
      ...pairing(
        {
          cohort: 'last-warrior',
          split: 'holdout',
          matchup: foe.name,
          job: a.job,
          candidate: b.job,
        },
        a.rows,
        b.rows,
      ),
    );
  }
  holdout = { name: winner.name, ...summary(pairs) };
  console.log('HOLDOUT', JSON.stringify(holdout));
}
fs.writeFileSync(
  process.argv[3],
  JSON.stringify({ base, configs, discovery, holdout, records }, null, 2),
);
