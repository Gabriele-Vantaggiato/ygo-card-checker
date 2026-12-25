// Deliberately artificial legal fixtures; not a deck-strength benchmark.
import { validateJob, checkEngine, defaultEngine } from './common.mjs';
import { runBatch } from './benchmark.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine();
const three = (ids) => ids.flatMap((id) => [id, id, id]);
const bodies = three([
  69140098, 14898066, 79182538, 38445524, 58831685, 13039848, 4042268, 15025844, 85639257,
]);
const deck = {
  main: [...three([77538567, 77414722, 55713623, 12607053]), ...bodies, 5318639],
  extra: [],
  side: [],
};
const opponent = {
  main: [...three([19523799, 46918794, 8842266, 24068492]), ...bodies, 5318639],
  extra: [],
  side: [],
};
const opening = [77538567, 77414722, 12607053, 55713623, 69140098, 14898066];
let observed = 0,
  complete = 0;
for (const seed of [64, 65, 66, 67, 68, 69]) {
  const job = validateJob({
    deck,
    opponent,
    seed,
    training: { seat: 0, opening },
    cpuProfile: 'hat-tactical-v2',
    opponentCpuProfile: 'rogue-goat',
  });
  const [a] = await runBatch(dir, job, 40000);
  const hits = Object.entries(a?.cpuRules?.tested ?? {}).filter(([k]) =>
    k.startsWith('tactical.replay-'),
  );
  // Report sparse rule counters; training outcome is never a measured win rate.
  console.log(
    JSON.stringify({
      version: checkEngine(dir).version,
      seed,
      result: a?.result,
      openingMatch: a?.openingMatch,
      rules: a?.cpuRules,
      hits,
    }),
  );
  if (a?.openingMatch && ['win', 'loss', 'draw'].includes(a.result)) complete++;
  observed += hits.reduce((s, [, n]) => s + n, 0);
}
console.log(
  JSON.stringify({ complete, observed, note: 'targeted fixed-opening regression, not win rate' }),
);
