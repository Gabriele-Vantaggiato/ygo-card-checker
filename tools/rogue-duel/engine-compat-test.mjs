import assert from 'node:assert/strict';
import { loadRuntime } from './runtime.mjs';
import { asset, read, validateJob, defaultEngine, checkEngine } from './common.mjs';
import { effectLabelSource } from './effect-labels.mjs';
import { applyEngineCompat } from './engine-compat.mjs';
import { transcriptHash } from './cpu-replay.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  ds = read(asset('deck-roulette/hat.json')).decks;
const cases = [
  ['81731', '86532', 1192066372, 0],
  ['70769', '86936', 3438888879, 0],
  ['70491', '83776', 4045179859, 1],
  ['72774', '72771', 3637566597, 1],
  ['69080', '81750', 2394390506, 0],
];
for (const [a, b, seed, seat] of cases) {
  const deck = ds.find((x) => x.id === 'formatlibrary-' + a),
    opponent = ds.find((x) => x.id === 'formatlibrary-' + b);
  const job = validateJob({
    deck,
    opponent,
    seed,
    games: 2,
    cpuProfile: 'rogue-goat',
    opponentCpuProfile: 'rogue-goat',
  });
  const runtime = await loadRuntime(dir, job, {
    effectLabels: true,
    labelSource: effectLabelSource(),
  });
  const { MobileDuel, shuffleCPUDeck, api, data, scripts, cards } = runtime;
  const off = applyEngineCompat({ scripts, data, job, version: checkEngine(dir).version });
  assert.strictEqual(off.scripts, scripts);
  const adapted = applyEngineCompat({
    scripts,
    data,
    job,
    version: checkEngine(dir).version,
    enabled: true,
    redmdEnabled: true,
  });
  console.log('adapter', a, b, JSON.stringify(adapted.stats));
  assert.notStrictEqual(scripts, adapted.scripts);
  assert(!scripts['c88264978.lua']);
  const badVersion = applyEngineCompat({
    scripts,
    data,
    job,
    version: '0.2.68',
    enabled: true,
    redmdEnabled: true,
  });
  assert.strictEqual(badVersion.scripts, scripts);
  const pendulum = { ...job, opponent: { ...job.opponent, side: [20409757] } };
  const gated = applyEngineCompat({
    scripts,
    data,
    job: pendulum,
    version: '0.2.67',
    enabled: true,
    redmdEnabled: true,
  });
  assert.equal(gated.scripts['chain.lua'], scripts['chain.lua']);
  const changed = { ...scripts, 'chain.lua': scripts['chain.lua'] + ' ' };
  const refused = applyEngineCompat({
    scripts: changed,
    data,
    job,
    version: '0.2.67',
    enabled: true,
    redmdEnabled: true,
  });
  assert.equal(refused.scripts['chain.lua'], changed['chain.lua']);
  const existing = { ...scripts, 'c88264978.lua': 'existing-script' };
  const preserved = applyEngineCompat({
    scripts: existing,
    data,
    job,
    version: '0.2.67',
    enabled: true,
    redmdEnabled: true,
  });
  assert.equal(preserved.scripts['c88264978.lua'], 'existing-script');
  const noMod = applyEngineCompat({
    scripts,
    data,
    job,
    version: '0.2.67',
    enabled: true,
    redmdEnabled: true,
    redmdSource: '',
  });
  assert.equal(noMod.scripts['c88264978.lua'], undefined);
  let engine,
    state,
    decisions = 0;
  const digest = transcriptHash();
  try {
    engine = await new MobileDuel([...cards.values()]).init([data, adapted.scripts]);
    const pair = seat === 0 ? [job.deck, job.opponent] : [job.opponent, job.deck];
    const shuffled = pair.map((d, i) => shuffleCPUDeck(d.main, seed, i));
    state = engine.start(
      shuffled[0],
      shuffled[1],
      8000,
      8000,
      5,
      seed,
      pair[0].extra,
      pair[1].extra,
      '',
      5,
      null,
      2,
    );
    engine.replayRecord.noStore = true;
    while (!state.finished && state.turn <= job.maxTurns && decisions < job.maxDecisions) {
      const response = engine.auto();
      digest.add(engine.pending, response);
      state = engine.respond(response);
      decisions++;
    }
    console.log(
      JSON.stringify({
        a,
        b,
        seat,
        seed,
        errors: engine.errors,
        finished: state.finished,
        decisions,
        digest: digest.finish(),
      }),
    );
    assert.equal(engine.errors.length, 0);
    assert(state.finished);
  } finally {
    engine?.destroy();
  }
}
