import assert from 'node:assert/strict';
import {
  STRATEGY_BY_ID,
  DECLARATIVE_PROFILES,
  validateStrategy,
  chooseDeclarative,
  createStrategyMemory,
} from './declarative-policy.mjs';
import { CPU_PROFILES, createPolicy } from './cpu-profiles.mjs';
import {
  validateJob,
  asset,
  read,
  gameInfo,
  summarize,
  defaultEngine,
  checkEngine,
} from './common.mjs';
import { strategyDecks } from './strategy-decks.fixture.mjs';
import { goalChoice } from './goal-policy.mjs';
import { Worker } from 'node:worker_threads';
const cards = Object.freeze({
  grapha: 34230233,
  snoww: 60228941,
  broww: 79126789,
  gates: 33017655,
  dealings: 74117290,
  monk: 423585,
  chimera: 56746202,
  beast: 19139516,
  goblin: 83135907,
  factory: 28388296,
  storm: 48445393,
  golem: 82012319,
  astral: 45950291,
  queen: 90726340,
  c5: 69757518,
  photon: 65367484,
  tin: 18063928,
  star: 24610207,
  absZero: 40854197,
  naturia: 33198837,
  poly: 24094653,
  cyberTwin: 74157028,
  instant: 1845204,
  book: 14087893,
});
const M = {
  SELECT_IDLECMD: 1,
  SELECT_CHAIN: 2,
  SELECT_EFFECTYN: 3,
  SELECT_CARD: 4,
  SELECT_UNSELECT_CARD: 5,
};
const R = {
  SELECT_IDLECMD: 21,
  SELECT_CHAIN: 22,
  SELECT_EFFECTYN: 23,
  SELECT_CARD: 24,
  SELECT_UNSELECT_CARD: 25,
};
const L = { HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, EXTRA: 64, DECK: 1 };
const I = {
  SELECT_SUMMON: 0,
  SELECT_SPECIAL_SUMMON: 1,
  SELECT_MONSTER_SET: 3,
  SELECT_SPELL_SET: 4,
  SELECT_ACTIVATE: 5,
  TO_BP: 6,
  TO_EP: 7,
};
const api = {
  OcgMessageType: M,
  OcgResponseType: R,
  OcgLocation: L,
  SelectIdleCMDAction: I,
  OcgRace: { FIEND: 8n },
};
const monster = { type: 1, level: 4, attack: 1500, defense: 1000, race: 8n, attribute: 32 };
const data = Object.fromEntries(Object.values(cards).map((id) => [id, { ...monster }]));
for (const id of [
  cards.gates,
  cards.dealings,
  cards.factory,
  cards.storm,
  cards.astral,
  cards.poly,
  cards.instant,
  cards.book,
])
  data[id] = { type: 2 };
data[cards.queen] = { type: 0x800001, level: 4, race: 8192, attribute: 32 };
data[cards.c5] = { type: 0x800001, level: 6, race: 8192, attribute: 32 };
data[cards.absZero] = { type: 0x41, level: 8 };
data[cards.cyberTwin] = { type: 0x41, level: 8 };
data[cards.naturia] = { type: 0x2001, level: 5 };
const card = (code, location = L.HAND, sequence = 0, controller = 0, position = 1) => ({
  code,
  controller,
  location,
  sequence,
  position,
});
const idle = (code, action, index = 0) => ({
  code,
  response: { type: R.SELECT_IDLECMD, action, index },
});
function mock({
  m,
  hand = [],
  own = [],
  grave = [],
  spells = [],
  extra = [],
  enemy = [],
  opponentGrave = [],
  choices = [],
  auto,
  source,
  subject,
  hint,
  turn = 1,
} = {}) {
  let viewed = null,
    autoCalls = 0;
  const hidden = new Proxy(
    { position: 8, sequence: 4, controller: 1, location: L.MZONE },
    {
      get(o, k) {
        if (['code', 'attack', 'defense'].includes(k)) throw Error('Hidden opponent card read');
        return o[k];
      },
    },
  );
  return {
    pending: m ?? { type: M.SELECT_IDLECMD, player: 0 },
    turn,
    player: 0,
    phase: 4,
    lp: [8000, 8000],
    selectionHint: hint,
    effect: source ? { code: source, player: 0 } : null,
    materialSubject: subject,
    choices: () => choices,
    auto: () => {
      autoCalls++;
      if (!auto) throw Error('Unexpected upstream auto');
      return auto;
    },
    get autoCalls() {
      return autoCalls;
    },
    promptView: (p) => p,
    viewedBy: (p, cb) => {
      const prev = viewed;
      viewed = p;
      try {
        return cb();
      } finally {
        viewed = prev;
      }
    },
    query: (p, loc) => {
      assert.equal(viewed, 0, 'acting-seat official mask required');
      assert.ok(
        !(p === 1 && [L.HAND, L.DECK, L.EXTRA].includes(loc)) && loc !== L.DECK,
        'hidden zone queried',
      );
      return p === 0
        ? loc === L.HAND
          ? hand
          : loc === L.MZONE
            ? own
            : loc === L.GRAVE
              ? grave
              : loc === L.SZONE
                ? spells
                : loc === L.EXTRA
                  ? extra
                  : []
        : loc === L.MZONE
          ? [...enemy, hidden]
          : loc === L.SZONE
            ? []
            : loc === L.GRAVE
              ? opponentGrave
              : [];
    },
  };
}
const run = (id, e, memory = createStrategyMemory()) =>
  chooseDeclarative(STRATEGY_BY_ID[id], e, 0, data, api, memory);
const dw = 'hat-dark-world-v1',
  sc = 'hat-scrap-v1',
  ast = 'hat-astral-v1';
assert.equal(DECLARATIVE_PROFILES.length, 3);
assert.equal(CPU_PROFILES.length, 6);
const clone = (p) => JSON.parse(JSON.stringify(p));
const p = clone(STRATEGY_BY_ID[dw]);
// Validation tests use original raw JSON, not the normalized runtime object.
const raw = read(new URL('./strategy-profiles.json', import.meta.url));
for (const [mutate, pattern] of [
  [(x) => (x.version = 2), /version/],
  [(x) => (x.activation[0].when = [{ fact: 'eval', value: 'evil()' }]), /unknown fact/],
  [(x) => (x.activation[0].when = [{ zone: 'enemy-hand', min: 1 }]), /unsupported zone/],
  [(x) => (x.activation[0].action = 'fabricated'), /unsupported prompt/],
  [(x) => (x.activation[0].priority = 101), /integer/],
  [(x) => (x.plans[0].steps = ['nonexistent']), /unknown action step/],
  [(x) => (x.selection[0].hint = 9999), /unsupported hint/],
  [(x) => (x.hold[0].execute = 'anything'), /unsupported field/],
  [(x) => (x.activation[0].cards = [-1]), /integer/],
  [(x) => (x.activation[0].when = [{ zone: 'hand', min: 2, max: 1 }]), /min exceeds max/],
]) {
  const bad = clone(raw[0]);
  mutate(bad);
  assert.throws(() => validateStrategy(bad), pattern);
}
const legal = read(asset('card-knowledge/format-legality.json'));
for (const profile of DECLARATIVE_PROFILES) {
  for (const rule of [...profile.activation, ...profile.hold, ...profile.selection])
    for (const id of [
      ...(rule.cards ?? []),
      ...(rule.sources ?? []),
      ...(rule.prefer ?? []),
      ...(rule.avoid ?? []),
      ...rule.when.flatMap((c) => c.ids ?? []),
    ]) {
      assert.ok(
        legal.playable[id]?.includes('hat') && legal.maxCopies[id]?.hat > 0,
        'non-HAT profile card ' + id,
      );
    }
}
assert.equal(createPolicy('rogue-goat').choose(), null);
// Ordered plan prioritizes placing Gates before Dealings with a Fiend in the GY.
const m1 = {
  type: M.SELECT_IDLECMD,
  player: 0,
  activates: [card(cards.dealings), card(cards.gates, L.HAND, 1)],
};
const first = idle(cards.dealings, I.SELECT_ACTIVATE, 0),
  second = idle(cards.gates, I.SELECT_ACTIVATE, 1);
const e1 = mock({
  m: m1,
  hand: [card(cards.dealings), card(cards.gates, L.HAND, 1), card(cards.snoww, L.HAND, 2)],
  grave: [card(cards.broww, L.GRAVE)],
  choices: [first, second],
});
const mem = createStrategyMemory();
assert.equal(run(dw, e1, mem).rule, 'strategy.gates-place');
assert.equal(
  run(dw, e1, mem)?.rule,
  'strategy.dealings-discard',
  'step bounded per turn; next offered step',
);
assert.equal(run(dw, e1, mem), null, 'no repeated action after limits');
// Hold an unproductive discard spell, by using only a legal phase alternative.
const pass = { response: { type: R.SELECT_IDLECMD, action: I.TO_EP, index: null } };
const hold = mock({
  m: { type: M.SELECT_IDLECMD, player: 0, activates: [card(cards.dealings)] },
  hand: [card(cards.dealings)],
  choices: [first, pass],
  auto: first.response,
});
const h = run(dw, hold);
assert.deepEqual(h.response, pass.response);
assert.equal(h.rule, 'strategy.hold.dealings-no-payoff');
assert.equal(hold.autoCalls, 1);
const unchanged = mock({
  m: { type: M.SELECT_IDLECMD, player: 0, activates: [card(cards.dealings)] },
  hand: [card(cards.dealings)],
  choices: [first, pass],
  auto: pass.response,
});
assert.equal(run(dw, unchanged).passthrough, true);
assert.equal(unchanged.autoCalls, 1);
// Discard semantics: effect-specific source/hint, one own offered card.
const discardM = {
  type: M.SELECT_CARD,
  player: 0,
  min: 1,
  max: 1,
  selects: [card(cards.grapha), card(cards.snoww, L.HAND, 1), card(cards.book, L.HAND, 2)],
};
const discard = mock({ m: discardM, source: cards.dealings, hint: 501, hand: discardM.selects });
assert.deepEqual(run(dw, discard).response, { type: R.SELECT_CARD, indicies: [1] });
const notDiscard = mock({ m: discardM, source: cards.monk, hint: 501, hand: discardM.selects });
assert.equal(run(dw, notDiscard), null, 'never use discard-by-effect rule for a different source');
// Optional Scrap factory trigger with explicit core accept response.
const yes = { code: cards.factory, response: { type: R.SELECT_EFFECTYN, yes: true } },
  no = { code: cards.factory, response: { type: R.SELECT_EFFECTYN, yes: false } };
const trigger = mock({
  m: { type: M.SELECT_EFFECTYN, player: 0, code: cards.factory, location: L.SZONE },
  spells: [card(cards.factory, L.SZONE)],
  choices: [yes, no],
});
assert.deepEqual(run(sc, trigger).response, yes.response);
const noOffer = mock({
  m: { type: M.SELECT_EFFECTYN, player: 0, code: cards.factory, location: L.SZONE },
  choices: [no],
});
assert.equal(run(sc, noOffer), null, 'never invent accept');
// Scrap target choice from actual offered own Deck cards; Deck order not queried.
const summonM = {
  type: M.SELECT_CARD,
  player: 0,
  min: 1,
  max: 1,
  selects: [card(cards.beast, L.DECK, 0), card(cards.golem, L.DECK, 1)],
};
const factory = mock({ m: summonM, source: cards.factory, hint: 509 });
assert.deepEqual(run(sc, factory).response, { type: R.SELECT_CARD, indicies: [1] });
// Astral reserve selected as discard cost: choose actual other card.
const costM = {
  type: M.SELECT_CARD,
  player: 0,
  min: 1,
  max: 1,
  selects: [card(cards.astral, L.HAND), card(cards.book, L.HAND, 1)],
};
const cost = mock({ m: costM, source: cards.monk, hint: 501, hand: costM.selects });
assert.deepEqual(run(ast, cost).response, { type: R.SELECT_CARD, indicies: [1] });
// Material prompt honors config priorities and cannot treat null as confirm before min.
const own = [
  card(cards.tin, L.MZONE, 0),
  card(cards.star, L.MZONE, 1),
  card(cards.photon, L.MZONE, 2),
];
const materialM = {
  type: M.SELECT_UNSELECT_CARD,
  player: 0,
  select_cards: own,
  unselect_cards: [],
};
const offered = own.map((c, i) => ({
  code: c.code,
  response: { type: R.SELECT_UNSELECT_CARD, index: i },
}));
const materials = mock({
  m: materialM,
  own,
  subject: cards.queen,
  hint: 513,
  choices: [...offered, { response: { type: R.SELECT_UNSELECT_CARD, index: null } }],
});
assert.deepEqual(run(ast, materials).response, { type: R.SELECT_UNSELECT_CARD, index: 1 });
const confirm = mock({
  m: { ...materialM, select_cards: [own[0]], unselect_cards: own.slice(1) },
  own,
  subject: cards.queen,
  hint: 513,
  choices: [offered[0], { response: { type: R.SELECT_UNSELECT_CARD, index: null } }],
});
assert.deepEqual(run(ast, confirm).response, { type: R.SELECT_UNSELECT_CARD, index: null });
// Native goals choose exact offered target, never an unoffered summon or wrong Fusion outlet.
const native = mock({
  m: { type: M.SELECT_IDLECMD, player: 0, special_summons: [card(cards.naturia, L.EXTRA)] },
  extra: [card(cards.naturia, L.EXTRA)],
  choices: [idle(cards.naturia, I.SELECT_SPECIAL_SUMMON)],
});
assert.deepEqual(goalChoice(native, 0, cards.naturia, data, api), native.choices()[0].response);
const missing = mock({
  m: { type: M.SELECT_IDLECMD, player: 0 },
  extra: [card(cards.naturia, L.EXTRA)],
  choices: [],
});
assert.equal(goalChoice(missing, 0, cards.naturia, data, api), null);
const fusionM = {
  type: M.SELECT_CARD,
  player: 0,
  min: 1,
  max: 1,
  selects: [card(cards.cyberTwin, L.EXTRA, 0), card(cards.absZero, L.EXTRA, 1)],
};
const fusion = mock({ m: fusionM, source: cards.poly, hint: 509, extra: fusionM.selects });
assert.deepEqual(goalChoice(fusion, 0, cards.absZero, data, api), {
  type: R.SELECT_CARD,
  indicies: [1],
});
const wrong = mock({ m: fusionM, source: cards.book, hint: 509, extra: fusionM.selects });
assert.equal(goalChoice(wrong, 0, cards.absZero, data, api), null);
console.log(
  'PASS schema, HAT ids, ordered plan, bounded attempts, hold + passthrough, effect vs cost, triggers, legal targets, material priority, own-seat hidden sentinels, native exact goal',
);

if (process.argv.includes('--real')) {
  const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
    spec = checkEngine(dir);
  const opponent = read(asset('deck-roulette/hat.json')).decks.find(
    (d) => d.id === 'formatlibrary-86929',
  );
  const all = Object.entries(strategyDecks);
  function batch(job) {
    return new Promise((resolve, reject) => {
      const w = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { dir, job } }),
        results = [];
      const timer = setTimeout(() => {
        w.terminate();
        reject(Error('timeout'));
      }, 120000);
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
  const stats = (r) => ({
    profile: r.cpuProfile,
    played: r.played,
    wins: r.wins,
    losses: r.losses,
    draws: r.draws,
    capped: r.capped,
    failed: r.failed,
    winRate: r.winRate,
    goalRate: r.goalRate,
    rules: r.results.reduce((total, row) => {
      for (const [key, n] of Object.entries(row.cpuRules?.tested ?? {}))
        if (key.startsWith('strategy.')) total[key] = (total[key] ?? 0) + n;
      return total;
    }, {}),
    errors: r.results.filter((x) => x.error).map((x) => x.error),
  });
  for (const [id, deck] of all) {
    const job = validateJob({
      deck,
      opponent,
      games: 4,
      seed: 64,
      cpuProfile: id,
      ...(id === ast ? { goalId: cards.c5 } : {}),
    });
    const base = await batch({ ...job, cpuProfile: 'rogue-goat' }),
      result = await batch(job),
      repeat = await batch(job);
    assert.deepEqual(result, repeat);
    assert.equal(result.cpuProfile, id);
    assert.ok(result.played >= 1);
    assert.ok(Object.keys(stats(result).rules).length > 0, 'real declarative rule fired');
    console.log(
      'REAL',
      JSON.stringify({
        version: spec.version,
        deck: deck.name,
        baseline: stats(base),
        declarative: stats(result),
        repeat: 'identical',
      }),
    );
  }
  console.log('PASS real seeded profile runs');
}
