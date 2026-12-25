import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import {
  asset,
  read,
  validateJob,
  gameInfo,
  summarize,
  defaultEngine,
  checkEngine,
} from './common.mjs';
import { CPU_PROFILES, createPolicy } from './cpu-profiles.mjs';
import { hatChoice, createHatMemory } from './hat-policy.mjs';
const decks = read(asset('deck-roulette/hat.json')).decks;
const find = (id) => decks.find((d) => d.id === id);
const deck = find('formatlibrary-86929'),
  opp = find('formatlibrary-81727');
const job = validateJob({ deck, opponent: opp, games: 4, seed: 64, cpuProfile: 'hat-v1' });
assert.deepEqual(
  CPU_PROFILES.map((p) => p.id),
  [
    'rogue-goat',
    'hat-v1',
    'hat-tactical-v1',
    'hat-tactical-v2',
    'hat-dark-world-v1',
    'hat-scrap-v1',
    'hat-astral-v1',
  ],
);
assert.equal(job.cpuProfile, 'hat-v1');
assert.equal(job.opponentCpuProfile, 'rogue-goat');
assert.throws(() => validateJob({ ...job, cpuProfile: 'custom' }), /cpuProfile/);
assert.throws(() => validateJob({ ...job, opponentCpuProfile: 'hat' }), /opponentCpuProfile/);
assert.equal(createPolicy('rogue-goat').choose(), null);
assert.equal(summarize(job, [{ result: 'failed' }]).winRate, null);

const M = {
    SELECT_IDLECMD: 1,
    SELECT_CHAIN: 2,
    SELECT_EFFECTYN: 3,
    SELECT_CARD: 4,
    SELECT_POSITION: 5,
  },
  R = {
    SELECT_IDLECMD: 21,
    SELECT_CHAIN: 22,
    SELECT_EFFECTYN: 23,
    SELECT_CARD: 24,
    SELECT_POSITION: 25,
  },
  L = { HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, EXTRA: 64, DECK: 1 },
  I = { SELECT_SPECIAL_SUMMON: 3, SELECT_SUMMON: 1, SELECT_ACTIVATE: 5 };
const api = { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I };
const data = {
  65367484: { level: 4, attack: 2100, type: 1 },
  18063928: { level: 4, attack: 800, type: 1 },
  48739166: { level: 4, attack: 2100, type: 0x800001 },
  12014404: { level: 4, attack: 1500, type: 0x800001 },
  21044178: { level: 4, attack: 1700, type: 0x800001 },
  91812341: { level: 4, attack: 1600, type: 1 },
};
function card(code, sequence, position = 1) {
  return { code, sequence, position };
}
function mock({
  own = [],
  hand = [],
  extra = [],
  enemy = [],
  enemyGrave = [],
  lp = [8000, 8000],
  choices = [],
  pending = { type: M.SELECT_IDLECMD, player: 0 },
  turn = 1,
} = {}) {
  let viewed = null;
  const hidden = new Proxy(
    { position: 8, sequence: 4 },
    {
      get(o, k) {
        if (k === 'code' || k === 'attack' || k === 'defense')
          throw Error('Hidden opponent identity/stats accessed');
        return o[k];
      },
    },
  );
  return {
    pending,
    turn,
    lp,
    phase: 4,
    player: 0,
    choices: () => choices,
    promptView: (p) => p,
    viewedBy: (p, cb) => {
      viewed = p;
      try {
        return cb();
      } finally {
        viewed = null;
      }
    },
    query: (p, loc) => {
      assert.equal(viewed, 0); // all custom reads scoped to acting seat
      assert.ok(
        !(p === 1 && [L.HAND, L.DECK, L.EXTRA].includes(loc)),
        'Opponent hidden region read',
      );
      if (p === 0)
        return loc === L.MZONE ? own : loc === L.HAND ? hand : loc === L.EXTRA ? extra : [];
      return loc === L.MZONE ? [...enemy, hidden] : loc === L.GRAVE ? enemyGrave : [];
    },
    specialSummoned: () => true,
  };
}
function legal(code, action, index = 0) {
  return { code, response: { type: R.SELECT_IDLECMD, action, index } };
}
const ext = mock({
  hand: [card(65367484, 0), card(18063928, 1)],
  extra: [card(48739166, 0)],
  choices: [legal(65367484, I.SELECT_SPECIAL_SUMMON), legal(18063928, I.SELECT_SUMMON, 1)],
});
const memory = createHatMemory();
assert.deepEqual(hatChoice(ext, 0, data, api, memory), {
  response: ext.choices()[0].response,
  rule: 'rank4.photon-before-normal',
});
assert.equal(hatChoice(ext, 0, data, api, memory), null, 'identical repeat falls back');
assert.equal(hatChoice(ext, 1, data, api, createHatMemory()), null, 'not acting player');
const cowboy = mock({
  lp: [8000, 800],
  own: [card(65367484, 0), card(18063928, 1)],
  extra: [card(12014404, 0)],
  choices: [legal(12014404, I.SELECT_SPECIAL_SUMMON)],
});
assert.equal(hatChoice(cowboy, 0, data, api, createHatMemory())?.rule, 'finish.cowboy');
const nothing = mock({
  lp: [8000, 800],
  own: [card(65367484, 0), card(18063928, 1)],
  extra: [card(12014404, 0)],
  choices: [],
});
assert.equal(
  hatChoice(nothing, 0, data, api, createHatMemory()),
  null,
  'never fabricates response',
);
console.log(
  'PASS profile validation, fallback, offered actions, repeat guard and hidden information sentinel',
);
if (process.argv.includes('--real')) {
  const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine();
  const spec = checkEngine(dir);
  function batch(job) {
    return new Promise((resolve, reject) => {
      const w = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { dir, job } }),
        results = [];
      const timer = setTimeout(() => {
        w.terminate();
        reject(Error('batch timeout'));
      }, 90000);
      w.on('message', (m) => {
        if (m.result) results.push(m.result);
        if (m.fatal) {
          clearTimeout(timer);
          w.terminate();
          reject(Error(m.fatal));
        }
        if (m.done) {
          clearTimeout(timer);
          w.terminate();
          resolve(summarize(job, results));
        }
      });
      w.on('error', (e) => {
        clearTimeout(timer);
        reject(e);
      });
    });
  }
  function stats(r) {
    return {
      games: r.games,
      wins: r.wins,
      losses: r.losses,
      draws: r.draws,
      capped: r.capped,
      failed: r.failed,
      played: r.played,
      interventions: r.cpuInterventions,
      rules: r.results.reduce((acc, row) => {
        for (const [k, v] of Object.entries(row.cpuRules?.tested ?? {})) acc[k] = (acc[k] ?? 0) + v;
        return acc;
      }, {}),
      errors: r.results.filter((x) => x.result === 'failed').map((x) => x.error),
    };
  }
  const seedArg = process.argv.find((x) => x.startsWith('--seed='));
  const benchmarkSeed = Number(seedArg?.split('=')[1] ?? 64);
  const matches = [
    [deck, opp],
    [opp, find('formatlibrary-83776')],
    [find('formatlibrary-83776'), deck],
  ];
  const results = [];
  for (const [d, o] of matches) {
    const base = validateJob({
      deck: d,
      opponent: o,
      games: 4,
      seed: benchmarkSeed,
      cpuProfile: 'rogue-goat',
    });
    const hat = { ...base, cpuProfile: 'hat-v1' };
    const a = await batch(base),
      b = await batch(hat),
      repeat = await batch(hat);
    assert.deepEqual(b, repeat);
    assert.equal(a.results.length, 4);
    assert.equal(b.results.length, 4);
    assert.ok(
      b.results.every((r) => r.opening?.[0] === 6 && r.opening?.[1] === 5),
      'MR2 start observed',
    );
    assert.ok(
      b.results.every((r) => r.cpuInterventions?.opponent === 0),
      'upstream opponent unchanged',
    );
    results.push(b);
    console.log(
      JSON.stringify({
        version: spec.version,
        seed: benchmarkSeed,
        deck: d.name,
        opponent: o.name,
        baseline: stats(a),
        hat: stats(b),
        repeat: 'identical',
      }),
    );
  }
  assert.ok(
    results.some((r) => r.cpuInterventions.tested > 0),
    'HAT vertical must actually act in a real match',
  );
  assert.ok(
    results.some((r) => r.played > 0),
    'At least one completed duel',
  );
  console.log('PASS HAT CPU full-duel deterministic benchmark');
}
