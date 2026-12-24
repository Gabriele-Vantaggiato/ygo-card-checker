// Diagnostic reproduction of public-corpus failures only, never modifies engine scripts or result classification.
import { loadRuntime } from './runtime.mjs';
import { asset, read, validateJob, defaultEngine } from './common.mjs';
import { transcriptHash } from './cpu-replay.mjs';
import { effectLabelSource } from './effect-labels.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  ds = read(asset('deck-roulette/hat.json')).decks;
const cases = [
  ['81731', '86532', 1192066372, 0],
  ['81731', '86532', 1192066372, 1],
  ['81731', '86532', 3846502141, 0],
  ['70769', '86936', 3438888879, 0],
  ['72774', '72771', /* heldout sample replaced by CLI report if supplied */ 64, 0],
];
const p = process.argv[2];
if (p) {
  const report = read(p),
    rs = report.rows.filter((r) => r.cohort === 'existing-deck' && r.baseline.result === 'failed');
  cases.length = 0;
  const picked = new Set();
  for (const r of rs) {
    if (picked.has(r.matchup)) continue;
    picked.add(r.matchup);
    const m = /formatlibrary-(\d+)-vs-formatlibrary-(\d+)/.exec(r.matchup);
    if (m) cases.push([m[1], m[2], r.seed, r.testedSeat, r.baseline.decisionTranscriptHash]);
    if (cases.length >= 5) break;
  }
}
function sanitize(errors) {
  return errors.slice(0, 3).map((e) => {
    const s = JSON.stringify(e);
    return {
      scripts: [...new Set(s.match(/c\d+\.(?:lua|initial_effect)/g) ?? [])],
      classes: [
        ...new Set(
          s.match(
            /\b(?:CHAININFO_[A-Z_]+|CHAININFO|attempt to (?:call|index|perform arithmetic)|stack overflow|bad argument #\d|nil value|Lua error|ERROR|exception|assertion failed|GetChainInfo|GetLocation|GetHandler|GetCode|GetFieldCard|script error)\b/gi,
          ) ?? [],
        ),
      ],
      shape: typeof e === 'object' ? Object.keys(e).slice(0, 6) : typeof e,
    };
  });
}
for (const [a, b, seed, seat, expected] of cases) {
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
  const { MobileDuel, shuffleCPUDeck, api, data, scripts, cards } = await loadRuntime(dir, job, {
    effectLabels: true,
    labelSource: effectLabelSource(),
  });
  let engine,
    decisions = 0,
    state,
    errorsCount = 0;
  const events = [],
    hash = transcriptHash();
  try {
    engine = await new MobileDuel([...cards.values()]).init([data, scripts]);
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
    const observe = () => {
      const errs = engine.errors ?? [];
      if (errs.length > errorsCount) {
        events.push({
          decision: decisions,
          turn: state.turn,
          finished: !!state.finished,
          lp: state.lp ? [...state.lp] : null,
          errors: sanitize(errs.slice(errorsCount)),
        });
        errorsCount = errs.length;
      }
    };
    observe();
    while (!state.finished && state.turn <= job.maxTurns && decisions < job.maxDecisions) {
      const response = engine.auto();
      hash.add(engine.pending, response);
      state = engine.respond(response);
      decisions++;
      observe();
    }
    const digest = hash.finish();
    console.log(
      JSON.stringify({
        deck: a,
        opponent: b,
        seed,
        seat,
        decisions,
        finished: state.finished ? { player: state.finished.player } : null,
        lp: state.lp,
        hashMatches: expected ? digest === expected : null,
        errorCount: errorsCount,
        events,
      }),
    );
  } catch (e) {
    console.log(
      JSON.stringify({
        deck: a,
        opponent: b,
        seed,
        seat,
        exception: sanitize([String(e.message)]),
        decisions,
      }),
    );
  } finally {
    engine?.destroy();
  }
}
