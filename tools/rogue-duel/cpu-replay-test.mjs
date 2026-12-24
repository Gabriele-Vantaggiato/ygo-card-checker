import {
  validReplayTrace,
  replaySeriesFromReport,
  validReplaySelection,
  compareOutcome,
} from '../../src/app/core/duel-lab/cpu-replay.models.ts';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { validateJob, gameInfo, asset, read, defaultEngine } from './common.mjs';
import { replayView, createReplayRecorder } from './cpu-replay.mjs';
import { buildHatCatalog, rank4Blueprint } from '../../src/app/core/duel-lab/deck-engine.ts';
const catalog = buildHatCatalog(
  read(asset('deck-builder/catalog.json')),
  read(asset('card-knowledge/roster.json')).roster,
  read(asset('banlists/hat-2014-04.json')),
  read(asset('card-knowledge/format-legality.json')),
);
const goal = 69757518;
const deck = rank4Blueprint(catalog.get(goal), catalog).deck;
const opponent = read(asset('deck-roulette/hat.json')).decks.find(
  (d) => d.id === 'formatlibrary-81727',
);
const opts = {
  deck,
  opponent,
  seed: 64,
  games: 4,
  cpuProfile: 'rogue-goat',
  opponentCpuProfile: 'rogue-goat',
  goalId: goal,
  goalPolicy: true,
};
assert.throws(() => validateJob({ ...opts, replay: { seat: 2 }, games: 1 }), /Replay requires/);
assert.throws(() => validateJob({ ...opts, replay: { seat: 1 }, games: 4 }), /exactly one/);
assert.deepEqual(gameInfo(validateJob({ ...opts, replay: { seat: 1 }, games: 1 }), 0), {
  seed: 64,
  testedSeat: 1,
});
const L = { HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, REMOVED: 32, EXTRA: 64, DECK: 1 };
const hidden = new Proxy(
  { position: 8 },
  {
    get(t, k) {
      if (['code', 'attack', 'defense'].includes(k))
        throw Error('Hidden opponent identity/stat read');
      return t[k];
    },
  },
);
let viewer = null;
const mock = {
  viewedBy(seat, cb) {
    viewer = seat;
    try {
      return cb();
    } finally {
      viewer = null;
    }
  },
  query(owner, location) {
    assert.equal(viewer, 0);
    assert.ok(!(owner === 1 && [L.HAND, L.EXTRA, L.DECK].includes(location)));
    if (owner === 1 && [L.MZONE, L.SZONE, L.REMOVED].includes(location)) return [hidden];
    if (owner === 0 && location === L.HAND) return [{ code: 65367484 }];
    return [];
  },
};
const state = {
  turn: 1,
  phase: 4,
  player: 0,
  lp: [8000, 8000],
  players: [
    { hand: [1], deck: 39, extra: 15 },
    { hand: [1, 2], deck: 38, extra: 15 },
  ],
};
const mask = replayView(mock, state, 0, { OcgLocation: L });
assert.equal(mask.enemy.hand, undefined);
assert.equal(mask.enemy.monsters[0].code, null);
assert.equal(mask.enemy.monsters[0].atk, null);
assert.equal(mask.enemy.banished[0], null);
const recorder = createReplayRecorder(mock, 0, { OcgLocation: L }, null);
for (let i = 0; i < 500; i++) recorder.capture({ ...state, turn: i + 1 }, i, null);
const bounded = recorder.finish();
assert.ok(bounded.frames.length <= 221);
assert.equal(bounded.frames[0].decision, 0);
assert.equal(bounded.frames.at(-1).decision, 499);
assert.equal(bounded.omittedFrames, 280);
console.log('PASS privacy, hidden opponent access, replay seat and bounded trace');
if (process.argv.includes('--real')) {
  const port = 4223,
    dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
    server = spawn(
      process.execPath,
      [
        new URL('./cli.mjs', import.meta.url).pathname.replace(/^\/(?=[A-Z]:)/i, ''),
        'serve',
        '--port',
        String(port),
        '--engine',
        dir,
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
  let output = '';
  server.stdout.on('data', (d) => (output += d));
  server.stderr.on('data', (d) => (output += d));
  const base = 'http://127.0.0.1:' + port,
    post = async (path, body) => {
      const res = await fetch(base + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(195000),
      });
      return { status: res.status, json: await res.json() };
    };
  try {
    let h;
    for (let i = 0; i < 100; i++) {
      try {
        h = await (await fetch(base + '/health')).json();
        if (h.ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    assert.ok(h?.replaySupported, output);
    const a = await post('/simulate', opts);
    assert.equal(a.status, 200);
    assert.equal(a.json.games, 4);
    assert.ok(a.json.played > 0);
    const row =
      a.json.results.find((r) => r.goalReached && ['win', 'loss', 'draw'].includes(r.result)) ??
      a.json.results.find(
        (r) => r.testedSeat === 1 && ['win', 'loss', 'draw'].includes(r.result),
      ) ??
      a.json.results[0];
    const replay = { ...opts, seed: row.seed, games: 1, replay: { seat: row.testedSeat } };
    const r = await post('/replay', replay);
    assert.equal(r.status, 200);
    assert.equal(r.json.winRate, null);
    assert.equal(r.json.replay, true);
    const got = r.json.results[0];
    for (const k of [
      'seed',
      'testedSeat',
      'result',
      'turns',
      'decisions',
      'lp',
      'goalReached',
      'goalTurn',
      'decisionTranscriptHash',
    ])
      assert.deepEqual(got[k], row[k], k);
    assert.equal(r.json.simulationSignature, a.json.simulationSignature);
    assert.equal(r.json.engineVersion, a.json.engineVersion);
    assert.ok(validReplayTrace(got.trace, got.testedSeat), 'Frontend rejects actual trace');
    const series = replaySeriesFromReport(
      { source: 'adaptive', label: 'C5', deck, opponent, opponentName: opponent.name },
      a.json,
    );
    assert.ok(
      series && validReplaySelection({ series, index: 0 }),
      'Frontend rejects actual batch replay context',
    );
    assert.deepEqual(compareOutcome(row, got), []);
    assert.ok(got.trace.frames.length > 1, JSON.stringify(got.trace));
    assert.ok(!got.trace.captureError, got.trace.captureError);
    assert.equal(got.trace.frames[0].own.hand.length, row.testedSeat === 0 ? 6 : 5);
    assert.ok(
      got.trace.frames.every(
        (f) =>
          !Object.hasOwn(f.enemy, 'hand') &&
          f.enemy.monsters.every((c) => !c || c.position & 5 || c.code === null) &&
          f.enemy.spells.every((c) => !c || c.position & 5 || c.code === null),
      ),
    );
    assert.equal(got.trace.frames.at(-1).decision, got.decisions);
    if (got.goalReached)
      assert.ok(
        got.trace.frames.some(
          (f) =>
            f.turn === got.goalTurn &&
            f.own.monsters.some((c) => c?.code === goal && c.position & 5),
        ),
      );
    const repeated = await post('/replay', replay);
    assert.deepEqual(repeated.json, r.json);
    const disallowed = await post('/simulate', replay);
    assert.equal(disallowed.status, 400);
    const capped = await post('/replay', { ...replay, maxDecisions: 1 });
    assert.equal(capped.json.results[0].result, 'capped');
    assert.equal(capped.json.winRate, null);
    console.log(
      'PASS replay actual EDOPro',
      JSON.stringify({
        result: got.result,
        seat: got.testedSeat,
        seed: got.seed,
        turns: got.turns,
        decisions: got.decisions,
        goalReached: got.goalReached,
        goalTurn: got.goalTurn,
        frames: got.trace.frames.length,
        omitted: got.trace.omittedFrames,
      }),
    );
  } finally {
    server.kill();
  }
}
