import assert from 'node:assert/strict';
import { asset, read, validateJob, gameInfo, defaultEngine } from './common.mjs';
import { loadRuntime } from './runtime.mjs';
import { goalChoice } from './goal-policy.mjs';
import { goalChoice as legacyGoal } from './goal-policy-v1.fixture.mjs';
import { xyzMaterialChoice } from './xyz-material-policy.mjs';
const IDS = {
  c5: 69757518,
  solda: 18511599,
  atum: 27337596,
  queen: 90726340,
  head: 53244294,
  thunder: 84417082,
  photon: 65367484,
  tin: 18063928,
  goblin: 25259669,
  kage: 94656263,
  star: 24610207,
  astral: 45950291,
  instant: 1845204,
  karbonala: 54541900,
  arma: 28985331,
  monk: 423585,
  book: 14087893,
  night: 89882100,
};
const M = {
  SELECT_IDLECMD: 1,
  SELECT_CARD: 2,
  SELECT_UNSELECT_CARD: 3,
  SELECT_EFFECTYN: 4,
  SELECT_CHAIN: 5,
  SELECT_OPTION: 6,
};
const R = {
  SELECT_IDLECMD: 21,
  SELECT_CARD: 22,
  SELECT_UNSELECT_CARD: 23,
  SELECT_EFFECTYN: 24,
  SELECT_CHAIN: 25,
  SELECT_OPTION: 26,
};
const L = { MZONE: 4, HAND: 2, EXTRA: 64, GRAVE: 16, SZONE: 8, DECK: 1 };
const I = { SELECT_SPECIAL_SUMMON: 1, SELECT_SUMMON: 0, SELECT_ACTIVATE: 5 };
const api = { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I };
const xyzData = (rank, attr) => ({
  level: rank,
  type: 0x800001,
  race: 8192,
  attribute: attr,
  attack: 1500,
});
const bodyData = { type: 1, level: 4, attack: 1000, defense: 1000 };
const data = {
  [IDS.c5]: xyzData(6, 32),
  [IDS.queen]: xyzData(4, 32),
  [IDS.solda]: xyzData(6, 4),
  [IDS.head]: xyzData(4, 4),
  [IDS.atum]: xyzData(6, 16),
  [IDS.thunder]: xyzData(4, 16),
  [IDS.photon]: bodyData,
  [IDS.tin]: bodyData,
  [IDS.goblin]: bodyData,
  [IDS.kage]: bodyData,
  [IDS.star]: bodyData,
  [IDS.arma]: bodyData,
  [IDS.monk]: bodyData,
  [IDS.astral]: { type: 2 },
  [IDS.instant]: { type: 2 },
  [IDS.book]: { type: 2 },
  [IDS.karbonala]: { ...bodyData, type: 0x41 },
};
const card = (code, sequence, location = L.MZONE) => ({
  code,
  controller: 0,
  sequence,
  location,
  position: 1,
});
const idle = (code, action, index = 0) => ({
  code,
  response: { type: R.SELECT_IDLECMD, action, index },
});
function mock({
  own = [],
  hand = [],
  extra = [],
  grave = [],
  back = [],
  choices = [],
  m = { player: 0, type: M.SELECT_IDLECMD },
  source,
  hint,
  subject,
} = {}) {
  let viewed = null;
  const engine = {
    pending: m,
    turn: 1,
    phase: 4,
    player: 0,
    lp: [8000, 8000],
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
    query: (p, l) => {
      assert.equal(viewed, 0);
      assert.equal(p, 0, 'goal policy may only query own seat');
      assert.notEqual(l, L.DECK, 'no deck order');
      return l === L.MZONE
        ? own
        : l === L.HAND
          ? hand
          : l === L.EXTRA
            ? extra
            : l === L.SZONE
              ? back
              : l === L.GRAVE
                ? grave
                : [];
    },
    effect: source ? { code: source, player: 0 } : null,
    selectionHint: hint,
    materialSubject: subject,
  };
  return engine;
}
for (const [goal, bridge, n] of [
  [IDS.solda, IDS.head, 3],
  [IDS.atum, IDS.thunder, 3],
  [IDS.c5, IDS.queen, 2],
]) {
  const own = Array.from({ length: n - 1 }, (_, i) => card(i === 0 ? IDS.tin : IDS.star, i));
  const hand = [card(IDS.astral, 0, L.HAND), card(IDS.instant, 1, L.HAND)];
  const extra = [card(goal, 0, L.EXTRA), card(bridge, 1, L.EXTRA), card(IDS.karbonala, 2, L.EXTRA)];
  const effect = idle(IDS.instant, I.SELECT_ACTIVATE, 0);
  const e = mock({ own, hand, extra, choices: [effect] });
  assert.deepEqual(
    goalChoice(e, 0, goal, data, api),
    effect.response,
    'last required body must be pursued',
  );
  assert.equal(goalChoice(e, 0, goal, data, api), null, 'identical prompts fall back');
  const xyz = idle(bridge, I.SELECT_SPECIAL_SUMMON, 1);
  const e2 = mock({ own: [...own, card(IDS.goblin, n - 1)], hand, extra, choices: [xyz, effect] });
  assert.deepEqual(
    goalChoice(e2, 0, goal, data, api),
    xyz.response,
    'prefer exact offered bridge, do not spend Instant unnecessarily',
  );
}
const e3 = mock({
  own: [card(IDS.tin, 0)],
  hand: [card(IDS.astral, 0, L.HAND), card(IDS.monk, 1, L.HAND)],
  extra: [card(IDS.solda, 0, L.EXTRA), card(IDS.head, 1, L.EXTRA)],
  choices: [idle(IDS.monk, I.SELECT_SUMMON)],
});
assert.equal(
  goalChoice(e3, 0, IDS.solda, data, api),
  null,
  'do not pursue impossible third-body line via sole Rank-Up discard',
);
const materials = [card(IDS.arma, 0), card(IDS.star, 1), card(IDS.photon, 2)];
const options = materials.map((c, i) => ({
  code: c.code,
  response: { type: R.SELECT_UNSELECT_CARD, index: i },
}));
const m = { player: 0, type: M.SELECT_UNSELECT_CARD, select_cards: materials, unselect_cards: [] };
const sel = mock({
  own: materials,
  extra: [card(IDS.queen, 0, L.EXTRA)],
  hand: [card(IDS.astral, 0, L.HAND)],
  m,
  choices: [...options, { response: { type: R.SELECT_UNSELECT_CARD, index: null } }],
  hint: 513,
  subject: IDS.queen,
});
assert.equal(
  sel.viewedBy(0, () => xyzMaterialChoice(sel, 0, data, api)).response.index,
  1,
  'prefer Star Drawing; null is cancel before minimum',
);
const conf = mock({
  own: materials,
  m: { ...m, select_cards: [materials[0]], unselect_cards: materials.slice(1) },
  choices: [
    { response: { type: R.SELECT_UNSELECT_CARD, index: 0 } },
    { response: { type: R.SELECT_UNSELECT_CARD, index: null } },
  ],
  hint: 513,
  subject: IDS.queen,
});
assert.equal(
  conf.viewedBy(0, () => xyzMaterialChoice(conf, 0, data, api)).response.index,
  null,
  'confirm at exact two-body minimum',
);
const bad = mock({
  own: materials,
  m: { ...m, select_cards: [{ ...materials[0], controller: 1 }] },
  choices: options,
  hint: 513,
  subject: IDS.queen,
});
assert.equal(
  bad.viewedBy(0, () => xyzMaterialChoice(bad, 0, data, api)),
  null,
  'no opponent material',
);
console.log(
  'PASS 2/3-material planning, offered-response-only, material-value/cancel guard, repeat guard and own-seat masking',
);

if (process.argv.includes('--real')) {
  const goals = [
    [IDS.solda, IDS.head],
    [IDS.atum, IDS.thunder],
    [IDS.c5, IDS.queen],
  ];
  const { buildHatCatalog } = await import('../../src/app/core/duel-lab/deck-rules.ts');
  const { rank4Blueprint, directRank4Blueprint } = await import(
    '../../src/app/core/duel-lab/rank-up.ts'
  );
  const catalog = buildHatCatalog(
    read(asset('deck-builder/catalog.json')),
    read(asset('card-knowledge/roster.json')).roster,
    read(asset('banlists/hat-2014-04.json')),
    read(asset('card-knowledge/format-legality.json')),
  );
  const makeDeck = (goal, bridge) => {
    const bp =
      goal === bridge
        ? directRank4Blueprint(catalog.get(goal), catalog)
        : rank4Blueprint(catalog.get(goal), catalog);
    assert.ok(bp, 'current generated blueprint');
    assert.equal(bp.bridge.id, bridge);
    assert.equal(bp.materials, bridge === IDS.queen ? 2 : 3);
    return bp.deck;
  };
  const opponent = read(asset('deck-roulette/hat.json')).decks.find(
    (d) => d.id === 'formatlibrary-86929',
  );
  const base = validateJob({
    deck: makeDeck(...goals[0]),
    opponent,
    games: 4,
    seed: 64,
    goalId: goals[0][0],
  });
  const rt = await loadRuntime(process.env.ROGUE_DUEL_ENGINE || defaultEngine(), base);
  const modes = { upstream: () => null, legacy: legacyGoal, new: goalChoice };
  const actualAPI = rt.api;
  async function duel(job, mode, index, opening) {
    const info = gameInfo(job, index),
      seat = opening ? 0 : info.testedSeat;
    const pair = seat === 0 ? [job.deck, job.opponent] : [job.opponent, job.deck];
    const shuffled = pair.map((d, i) => {
      if (!opening || i !== seat) return rt.shuffleCPUDeck(d.main, info.seed, i);
      const rest = [...d.main];
      for (const id of opening) {
        const j = rest.indexOf(id);
        assert.ok(j >= 0);
        rest.splice(j, 1);
      }
      return [...rt.shuffleCPUDeck(rest, info.seed, i), ...opening];
    });
    const engine = await new rt.MobileDuel([...rt.cards.values()]).init([rt.data, rt.scripts]);
    let s,
      goalTurn = null,
      decisions = 0,
      interventions = 0,
      observed = [],
      goalMaterials = null;
    try {
      s = engine.start(
        shuffled[0],
        shuffled[1],
        8000,
        8000,
        5,
        info.seed,
        pair[0].extra,
        pair[1].extra,
        '',
        5,
        null,
        2,
      );
      engine.replayRecord.noStore = true;
      assert.deepEqual(
        s.players.map((p) => p.hand.length),
        [6, 5],
      );
      if (opening) {
        observed = engine
          .query(seat, actualAPI.OcgLocation.HAND)
          .filter(Boolean)
          .map((c) => c.code);
        assert.deepEqual([...observed].sort(), [...opening].sort());
      }
      const observe = () => {
        if (goalTurn !== null) return;
        const c = engine
          .query(seat, actualAPI.OcgLocation.MZONE)
          .find((c) => c?.code === job.goalId && c.position & 5);
        if (c) {
          goalTurn = s.turn;
          goalMaterials = Array.isArray(c.overlay)
            ? c.overlay.length
            : Array.isArray(c.overlays)
              ? c.overlays.length
              : null;
        }
      };
      observe();
      while (!s.finished && s.turn <= 80 && decisions < 5000) {
        const guided = modes[mode](engine, seat, job.goalId, rt.data, actualAPI);
        if (guided) interventions++;
        s = engine.respond(guided ?? engine.auto());
        decisions++;
        observe();
        if (opening && goalTurn === 1) break;
        if (opening && s.turn > 1) break;
      }
      const result = engine.errors?.length
        ? 'failed'
        : opening
          ? 'training'
          : !s.finished
            ? 'capped'
            : s.finished.player === seat
              ? 'win'
              : s.finished.player === 1 - seat
                ? 'loss'
                : 'draw';
      return {
        seed: info.seed,
        seat,
        goalTurn,
        goalMaterials,
        decisions,
        interventions,
        result,
        turn: s.turn,
        lp: s.lp,
        ...(opening ? { opening: observed } : {}),
        ...(engine.errors?.length ? { error: String(engine.errors[0]).slice(0, 250) } : {}),
      };
    } catch (e) {
      return {
        seed: info.seed,
        seat,
        goalTurn,
        goalMaterials,
        decisions,
        interventions,
        result: 'failed',
        error: String(e.message || e).slice(0, 250),
      };
    } finally {
      engine.destroy();
    }
  }
  const stats = (rows) => ({
    games: rows.length,
    wins: rows.filter((x) => x.result === 'win').length,
    losses: rows.filter((x) => x.result === 'loss').length,
    draws: rows.filter((x) => x.result === 'draw').length,
    capped: rows.filter((x) => x.result === 'capped').length,
    failed: rows.filter((x) => x.result === 'failed').length,
    goalReached: rows.filter((x) => !['capped', 'failed'].includes(x.result) && x.goalTurn !== null)
      .length,
    turn1: rows.filter((x) => !['capped', 'failed'].includes(x.result) && x.goalTurn === 1).length,
    interventions: rows.reduce((n, x) => n + x.interventions, 0),
    errors: rows.filter((x) => x.error).map((x) => x.error),
  });
  // Repeat each deterministic fixed scenario exactly and verify the actual target was produced.
  const fixed = [
    [goals[0], [IDS.tin, IDS.star, IDS.instant, IDS.astral, IDS.book, IDS.night]],
    [goals[1], [IDS.photon, IDS.goblin, IDS.star, IDS.astral, IDS.book, IDS.night]],
    [goals[0], [7409792, IDS.photon, IDS.arma, IDS.astral, IDS.book, IDS.night]],
    [goals[2], [IDS.photon, IDS.arma, IDS.astral, IDS.instant, IDS.book, IDS.night]],
    [
      [IDS.head, IDS.head],
      [7409792, IDS.photon, IDS.arma, IDS.instant, IDS.book, IDS.night],
    ],
  ];
  for (const [g, h] of fixed) {
    const job = validateJob({
      deck: makeDeck(...g),
      opponent,
      games: 1,
      seed: 64,
      goalId: g[0],
      training: { seat: 0, opening: h },
    });
    const a = await duel(job, 'new', 0, h),
      b = await duel(job, 'new', 0, h);
    assert.deepEqual(a, b);
    console.log('TRAINING', JSON.stringify({ goal: g[0], ...a }));
    assert.equal(a.goalTurn, 1, 'fixed legal training goal reached on turn 1');
    assert.notEqual(a.result, 'failed');
  }
  const seeds = (process.argv.find((s) => s.startsWith('--seed='))?.split('=')[1] ?? '64,2024')
    .split(',')
    .map(Number);
  for (const seed of seeds)
    for (const g of goals) {
      const job = validateJob({ deck: makeDeck(...g), opponent, games: 4, seed, goalId: g[0] });
      const runs = {};
      for (const mode of Object.keys(modes)) {
        const rows = [];
        for (let i = 0; i < job.games; i++) rows.push(await duel(job, mode, i));
        runs[mode] = rows;
      }
      const repeated = [];
      for (let i = 0; i < job.games; i++) repeated.push(await duel(job, 'new', i));
      assert.deepEqual(runs.new, repeated);
      assert.ok(
        runs.new.some((row) => row.interventions > 0),
        'new policy actually intervenes',
      );
      console.log(
        'BENCHMARK',
        JSON.stringify({
          seed,
          goal: g[0],
          bridge: g[1],
          upstream: stats(runs.upstream),
          legacy: stats(runs.legacy),
          new: stats(runs.new),
          repeat: 'identical',
        }),
      );
    }
  console.log('PASS deterministic full-duel goal benchmark and observed fixed-hand training');
}
