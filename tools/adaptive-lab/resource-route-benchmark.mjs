import fs from 'node:fs';
import { buildHatCatalog } from '../../src/app/core/duel-lab/deck-rules.ts';
import { resourceRoutePlans } from '../../src/app/core/duel-lab/resource-route-planner.ts';
import { defaultEngine, validateJob } from '../rogue-duel/common.mjs';
import { runBatch, pairing, compare } from '../rogue-duel/benchmark.mjs';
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
const card = (n) => [...c.values()].find((c) => c.name === n).id;
const goal = card('Dark Simorgh');
const frog = {
  main: [
    [2, 'Dark Simorgh'],
    [3, 'Swap Frog'],
    [3, 'Treeborn Frog'],
    [2, 'Ronintoadin'],
    [2, 'Dupe Frog'],
    [3, 'Battle Fader'],
    [1, 'Dandylion'],
    [1, 'Gorz the Emissary of Darkness'],
    [2, 'Tragoedia'],
    [3, 'Soul Exchange'],
    [3, 'Enemy Controller'],
    [2, 'Creature Swap'],
    [2, "Fiend's Sanctuary"],
    [1, 'Foolish Burial'],
    [1, 'Dark Hole'],
    [1, 'Soul Charge'],
    [1, 'Book of Moon'],
    [3, 'Caius the Shadow Monarch'],
    [3, 'Raiza the Storm Monarch'],
    [1, 'Mobius the Frost Monarch'],
  ].flatMap(([n, name]) => Array(n).fill(card(name))),
  extra: [],
  side: [],
};
const routes = resourceRoutePlans(c.get(goal), c, p, refs);
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine();
const groups = routes.map(() => []);
for (const [i, id] of (process.argv.includes('--quick')
  ? ['86929']
  : ['86929', '86526', '83776', '81727', '86532', '84122']
).entries()) {
  const opponent = refs.find((r) => r.id === 'formatlibrary-' + id);
  const job = validateJob({
    deck: frog,
    opponent,
    seed: 6400 + i * 100,
    games: process.argv.includes('--quick') ? 2 : 8,
    maxTurns: 50,
    maxDecisions: 1500,
    cpuProfile: 'rogue-goat',
    opponentCpuProfile: 'rogue-goat',
    goalId: goal,
  });
  const all = await Promise.all([
    runBatch(dir, job),
    ...routes.map((r) => runBatch(dir, validateJob({ ...job, deck: r.deck }))),
  ]);
  for (let j = 0; j < routes.length; j++)
    groups[j].push(
      ...pairing(
        { job, matchup: opponent.name, cohort: 'route', split: 'holdout' },
        all[0],
        all[j + 1],
      ),
    );
  for (const [idx, rows] of all.entries()) {
    const failures = [
      ...new Set(
        rows
          .filter((r) => r.result === 'failed' || r.result === 'missing')
          .map((r) => r.error ?? r.reason),
      ),
    ];
    if (failures.length) console.log('Engine failures', idx, failures);
  }
  console.log(
    opponent.name,
    all.map((rows) => [
      rows.length,
      rows.filter((r) => r.result === 'win').length,
      rows.filter((r) => r.goalReached).length,
      rows.filter((r) => r.result === 'failed').length,
    ]),
  );
}
for (let i = 0; i < groups.length; i++) {
  const valid = groups[i].filter(
    (r) =>
      ['win', 'loss', 'draw'].includes(r.baseline?.result) &&
      ['win', 'loss', 'draw'].includes(r.candidate?.result),
  );
  console.log(
    routes[i].referenceName,
    JSON.stringify({
      ...compare(groups[i]),
      baseGoal: valid.filter((r) => r.baseline.goalReached).length,
      newGoal: valid.filter((r) => r.candidate.goalReached).length,
    }),
  );
}
