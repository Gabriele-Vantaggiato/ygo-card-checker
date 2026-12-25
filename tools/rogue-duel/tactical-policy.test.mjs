import test from 'node:test';
import assert from 'node:assert/strict';
import { createPolicy, CPU_PROFILES, validatedCpuProfile } from './cpu-profiles.mjs';
import { createTacticalMemory, tacticalChoice } from './tactical-policy.mjs';
const M = {
  SELECT_IDLECMD: 1,
  SELECT_CHAIN: 2,
  SELECT_EFFECTYN: 3,
  SELECT_CARD: 4,
  SELECT_POSITION: 5,
  SELECT_UNSELECT_CARD: 6,
  SELECT_BATTLECMD: 7,
};
const R = {
  SELECT_IDLECMD: 21,
  SELECT_CHAIN: 22,
  SELECT_EFFECTYN: 23,
  SELECT_CARD: 24,
  SELECT_POSITION: 25,
  SELECT_UNSELECT_CARD: 26,
  SELECT_BATTLECMD: 27,
};
const L = { MZONE: 4, HAND: 2, SZONE: 8, GRAVE: 16, EXTRA: 64, DECK: 1 };
const I = { SELECT_ACTIVATE: 5, SELECT_SUMMON: 0, SELECT_SPECIAL_SUMMON: 1 };
const B = { SELECT_BATTLE: 1 };
const api = {
  OcgMessageType: M,
  OcgResponseType: R,
  OcgLocation: L,
  SelectIdleCMDAction: I,
  SelectBattleCMDAction: B,
};
const data = Object.fromEntries(
  [
    [86188410, 4, 1500, 1600],
    [41589166, 4, 1500, 1700],
    [32339440, 4, 1800, 200],
    [18063928, 4, 800, 2000],
    [34230233, 8, 2700, 1800],
    [60228941, 4, 1700, 0],
    [79126789, 3, 1400, 800],
    [9411399, 6, 800, 800],
    [33420078, 2, 400, 200],
    [99177923, 4, 1800, 1200],
    [56209279, 3, 0, 2000],
    [78371393, 10, 0, 0],
    [31764700, 12, 0, 0],
    [50449881, 5, 2400, 1800, 0x800001],
    [88760522, 5, 1600, 1200],
    [3534336, 5, 2000, 1500],
    [50366775, 5, 2400, 1000],
    [45950291, 0, 0, 0, 2],
    [76774528, 8, 2800, 2000, 0x2001],
    [51452091, 0, 0, 0, 4],
    [923596, 4, 1100, 1900],
  ].map(([id, level, attack, defense, type = 1]) => [id, { level, attack, defense, type }]),
);
const c = (code, sequence, controller = 0, location = L.MZONE, position = 1) => ({
  code,
  sequence,
  controller,
  location,
  position,
});
const hidden = (sequence, location = L.MZONE) =>
  new Proxy(
    { position: 8, sequence, controller: 1, location },
    {
      get(o, k) {
        if (['code', 'attack', 'defense'].includes(k)) throw Error('Hidden identify/stat read');
        return o[k];
      },
    },
  );
const select = (selects) => ({ type: M.SELECT_CARD, player: 0, min: 1, max: 1, selects });
const opt = (type, index, action) => ({ response: { type, index, action } });
function mock(
  pending,
  {
    hand = [],
    own = [],
    grave = [],
    enemy = [],
    back = [],
    enemyBack = [],
    extra = [],
    choices = [],
    effect,
    selectionHint,
    materialSubject,
    attacker,
    turn = 2,
    player = 0,
    attackCard,
    attackTarget,
    lp = [8000, 8000],
  } = {},
) {
  let view = null;
  return {
    pending,
    turn,
    phase: 4,
    player,
    lp,
    effect,
    selectionHint,
    materialSubject,
    attacker,
    attackCard,
    attackTarget,
    choices: () => choices,
    promptView: (m) => m,
    viewedBy: (p, cb) => {
      view = p;
      try {
        return cb();
      } finally {
        view = null;
      }
    },
    query: (p, z) => {
      assert.equal(view, 0);
      assert.ok(
        !(p === 1 && [L.HAND, L.EXTRA, L.DECK].includes(z)),
        'opponent hidden region accessed',
      );
      return p === 0
        ? z === L.HAND
          ? hand
          : z === L.MZONE
            ? own
            : z === L.GRAVE
              ? grave
              : z === L.EXTRA
                ? extra
                : z === L.SZONE
                  ? back
                  : []
        : z === L.MZONE
          ? enemy
          : z === L.SZONE
            ? enemyBack
            : [];
    },
  };
}
const run = (engine, mem = createTacticalMemory()) => tacticalChoice(engine, 0, data, api, mem);
test('registered experimental profile; baseline is unchanged', () => {
  assert.equal(validatedCpuProfile(), 'rogue-goat');
  assert.equal(CPU_PROFILES.find((p) => p.id === 'hat-tactical-v1').status, 'experimental');
  assert.equal(createPolicy('rogue-goat').choose(), null);
  assert.ok(createPolicy('hat-tactical-v1').memory);
});
test('trap removal avoids active Wildheart and Shien using public alternative', () => {
  const foe = [c(86188410, 0, 1), c(41589166, 1, 1), c(32339440, 2, 1)];
  const e = mock(select(foe), {
    enemy: foe,
    effect: { player: 0, code: 51717541 },
    selectionHint: 502,
  });
  assert.deepEqual(run(e)?.response.indicies, [2]);
});
test('trap removal never reads hidden card identity; may use a legal hidden alternative to immune cards', () => {
  const foe = [c(86188410, 0, 1), hidden(1)];
  const e = mock(select(foe), {
    enemy: foe,
    effect: { player: 0, code: 51717541 },
    selectionHint: 502,
  });
  const memory = createTacticalMemory();
  assert.deepEqual(run(e, memory)?.response.indicies, [1]);
  assert.equal(run(e, memory), null);
});
test('negated trap immunity does not hide a legal threat; active Decree abstains', () => {
  const foe = [{ ...c(86188410, 0, 1), is_disabled: true }, c(18063928, 1, 1)];
  assert.deepEqual(
    run(
      mock(select(foe), { enemy: foe, effect: { player: 0, code: 51717541 }, selectionHint: 502 }),
    )?.response.indicies,
    [1],
  ); // higher visible field value
  assert.equal(
    run(
      mock(select(foe), {
        enemy: foe,
        enemyBack: [c(51452091, 0, 1, L.SZONE)],
        effect: { player: 0, code: 51717541 },
        selectionHint: 502,
      }),
    ),
    null,
  );
});
test('discard cost preserves last Dark World engine payoff rather than pretending cost is effect', () => {
  const h = [c(60228941, 0, 0, L.HAND), c(9411399, 1, 0, L.HAND)];
  const e = mock(select(h), { hand: h, effect: { player: 0, code: 14536035 }, selectionHint: 501 });
  assert.deepEqual(run(e)?.response.indicies, [1]);
  assert.equal(run({ ...e, effect: { player: 0, code: 74117290 } }), null); // Dealings is effect-discard, not a cost.
});
test('revival prioritizes recurring engine over slightly stronger vanilla body', () => {
  const g = [c(32339440, 0, 0, L.GRAVE), c(18063928, 1, 0, L.GRAVE)];
  assert.deepEqual(
    run(mock(select(g), { grave: g, effect: { player: 0, code: 97077563 }, selectionHint: 509 }))
      ?.response.indicies,
    [0],
  );
  assert.equal(
    run(mock(select(g), { grave: g, effect: { player: 1, code: 97077563 }, selectionHint: 509 })),
    null,
  );
});
test('exact generic Rank 5 materials retain stronger third body; hidden/mixed prompts abstain', () => {
  const own = [c(88760522, 0), c(3534336, 1), c(50366775, 2)];
  const m = { type: M.SELECT_CARD, player: 0, min: 2, max: 2, selects: own };
  const e = mock(m, { own, materialSubject: 50449881, selectionHint: 513 });
  assert.deepEqual(run(e)?.response.indicies, [0, 1]);
  assert.equal(
    run(
      mock(
        { ...m, selects: [...own.slice(0, 2), hidden(3)] },
        { own, enemy: [hidden(3)], materialSubject: 50449881, selectionHint: 513 },
      ),
    ),
    null,
  );
});
test('Never confirm insufficient material selection and no fabricated action', () => {
  const own = [c(88760522, 0), c(3534336, 1)];
  const m = {
    type: M.SELECT_UNSELECT_CARD,
    player: 0,
    select_cards: [own[1]],
    unselect_cards: [own[0]],
    can_finish: false,
  };
  const e = mock(m, {
    own,
    materialSubject: 50449881,
    selectionHint: 513,
    choices: [opt(R.SELECT_UNSELECT_CARD, null)],
  });
  assert.equal(run(e), null);
});
test('attack-position and visible lethal prevention only from offered responses', () => {
  const pos = { type: M.SELECT_POSITION, player: 0, positions: 5, code: 78371393 };
  const pick = { response: { type: R.SELECT_POSITION, position: 1 } };
  assert.deepEqual(run(mock(pos, { choices: [pick] }))?.response, pick.response);
  assert.equal(run(mock(pos)), null);
  const foe = [c(34230233, 0, 1)];
  const m = { type: M.SELECT_CHAIN, player: 0, selects: [c(4906301, 0, 0, L.GRAVE)] };
  const e = mock(m, {
    enemy: foe,
    player: 1,
    lp: [1000, 8000],
    attackCard: { controller: 1, sequence: 0 },
    choices: [opt(R.SELECT_CHAIN, 0)],
  });
  assert.equal(run(e)?.rule, 'tactical.prevent-visible-lethal');
});
test('net-value wipe requires visible threats and exact activation', () => {
  const enemies = [c(32339440, 0, 1), c(923596, 1, 1)];
  const p = { type: M.SELECT_IDLECMD, player: 0, activates: [c(53129443, 0, 0, L.HAND)] };
  const e = mock(p, { enemy: enemies, choices: [opt(R.SELECT_IDLECMD, 0, I.SELECT_ACTIVATE)] });
  assert.equal(run(e)?.rule, 'tactical.wipe-net-value');
  assert.notEqual(
    run(
      mock(p, {
        enemy: [...enemies, hidden(3)],
        choices: [opt(R.SELECT_IDLECMD, 0, I.SELECT_ACTIVATE)],
      }),
    )?.rule,
    'tactical.wipe-net-value',
  );
  assert.notEqual(run(mock(p, { enemy: enemies, choices: [] }))?.rule, 'tactical.wipe-net-value');
});

test('disabled immunity can be selected when it is the stronger target', () => {
  const foe = [{ ...c(86188410, 0, 1), is_disabled: true, attack: 3200 }, c(18063928, 1, 1)];
  assert.deepEqual(
    run(
      mock(select(foe), { enemy: foe, effect: { player: 0, code: 51717541 }, selectionHint: 502 }),
    )?.response.indicies,
    [0],
  );
});
test('explicit can_finish false forbids confirmation even after selecting exact count', () => {
  const own = [c(88760522, 0), c(3534336, 1)];
  const m = {
    type: M.SELECT_UNSELECT_CARD,
    player: 0,
    select_cards: [],
    unselect_cards: own,
    can_finish: false,
  };
  const e = mock(m, {
    own,
    materialSubject: 50449881,
    selectionHint: 513,
    choices: [opt(R.SELECT_UNSELECT_CARD, null)],
  });
  assert.equal(run(e), null);
});
test('Yubel Nightmare prioritizes face-up ATK payoff without inspecting unknown targets', () => {
  const own = [c(31764700, 0)];
  const foe = [c(32339440, 0, 1), c(34230233, 1, 1), hidden(2)];
  const e = mock(select(foe), {
    own,
    enemy: foe,
    attacker: { player: 0, sequence: 0 },
    selectionHint: 549,
  });
  assert.deepEqual(run(e)?.response.indicies, [1]);
});

test('replay v2 preserves legal costly negate vs isolated small burn at high LP', () => {
  const make = (lp = 8000, cards = [{ code: 77538567, controller: 0 }]) => {
    const e = mock(
      { type: M.SELECT_CHAIN, player: 0, selects: cards },
      { lp: [lp, 8000], choices: [opt(R.SELECT_CHAIN, 0), opt(R.SELECT_CHAIN, null)] },
    );
    e.activeChain = [{ code: 19523799, player: 1 }];
    return e;
  };
  assert.equal(run(make(), createTacticalMemory(true))?.rule, 'tactical.replay-save-costly-negate');
  assert.equal(run(make(), createTacticalMemory(true))?.response.index, null);
  assert.notEqual(run(make(), createTacticalMemory())?.rule, 'tactical.replay-save-costly-negate');
  assert.notEqual(
    run(make(800), createTacticalMemory(true))?.rule,
    'tactical.replay-save-costly-negate',
  );
  assert.notEqual(
    run(
      make(8000, [
        { code: 77538567, controller: 0 },
        { code: 55713623, controller: 0 },
      ]),
      createTacticalMemory(true),
    )?.rule,
    'tactical.replay-save-costly-negate',
  );
});
test('replay v2 saves Shrink only after observed protection and legal pass', () => {
  const make = (protectedNow, pass = true) => {
    const e = mock(
      { type: M.SELECT_CHAIN, player: 0, selects: [{ code: 55713623, controller: 0 }] },
      {
        player: 1,
        attackCard: { controller: 1, sequence: 0 },
        attackTarget: null,
        choices: [opt(R.SELECT_CHAIN, 0), ...(pass ? [opt(R.SELECT_CHAIN, null)] : [])],
      },
    );
    e.battleProtected = [protectedNow, false];
    return e;
  };
  assert.equal(run(make(true), createTacticalMemory(true))?.rule, 'tactical.replay-save-shrink');
  assert.notEqual(
    run(make(false), createTacticalMemory(true))?.rule,
    'tactical.replay-save-shrink',
  );
  assert.notEqual(
    run(make(true, false), createTacticalMemory(true))?.rule,
    'tactical.replay-save-shrink',
  );
});
