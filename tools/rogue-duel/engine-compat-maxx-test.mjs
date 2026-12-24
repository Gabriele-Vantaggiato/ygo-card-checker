import assert from 'node:assert/strict';
import { asset, read, validateJob, defaultEngine, checkEngine, getCatalog } from './common.mjs';
import { loadRuntime } from './runtime.mjs';
import { effectLabelSource } from './effect-labels.mjs';
import { applyEngineCompat } from './engine-compat.mjs';
import { parseYdk } from './benchmark.mjs';
import { describeAction } from './arena-actions.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  ds = read(asset('deck-roulette/hat.json')).decks;
const deck = parseYdk(read(asset('protocollo/academy.json')).deck),
  opponent = ds.find((x) => x.id === 'formatlibrary-81731');
const job = validateJob({ deck, opponent, games: 2 });
const engineContext = await loadRuntime(dir, job, {
  effectLabels: true,
  labelSource: effectLabelSource(),
});
const { MobileDuel, shuffleCPUDeck, api, data, scripts, cards } = engineContext;
const compat = applyEngineCompat({
  scripts,
  data,
  job,
  version: checkEngine(dir).version,
  enabled: true,
});
assert(compat.stats.applied.some((x) => x.script === 'chain.lua'));
const opening0 = [41386308, 72537897, 14087893, 22567609, 54447022, 56747793];
const opening1 = [23434538, 53804307, 48686504, 51852507, 25824484];
const shuffled = [job.deck, job.opponent].map((d, i) => {
  const rest = [...d.main],
    list = i === 0 ? opening0 : opening1;
  for (const id of list) {
    const at = rest.indexOf(id);
    assert(at >= 0);
    rest.splice(at, 1);
  }
  return [...shuffleCPUDeck(rest, 64, i), ...list];
});
const name = (id) => cards.get(id)?.name ?? id;
const M = api.OcgMessageType,
  R = api.OcgResponseType,
  L = api.OcgLocation;
let engine,
  state,
  initialOpp,
  obe = false,
  maxx = false,
  xyz = false,
  obeCount = null,
  xyzCount = null,
  selected = 0;
try {
  engine = await new MobileDuel([...cards.values()]).init([data, compat.scripts]);
  state = engine.start(
    shuffled[0],
    shuffled[1],
    8000,
    8000,
    5,
    64,
    job.deck.extra,
    job.opponent.extra,
    '',
    5,
    null,
    2,
  );
  engine.replayRecord.noStore = true;
  const hand = (i) =>
      engine
        .query(i, L.HAND)
        .filter(Boolean)
        .map((c) => c.code),
    field = (i) =>
      engine
        .query(i, L.MZONE)
        .filter(Boolean)
        .map((c) => c.code);
  const own = hand(0),
    foe = hand(1);
  assert.deepEqual([...own].sort(), [...opening0].sort());
  assert.deepEqual([...foe].sort(), [...opening1].sort());
  initialOpp = foe.length;
  for (let n = 0; n < 80 && !state.finished; n++) {
    const m = engine.pending,
      choices = engine.choices(m);
    const pick = (id, action) =>
      choices.find(
        (c) =>
          c.code === id &&
          (!action || describeAction(m, c.response, api, m.player).action === action),
      );
    let chosen = null;
    if (m.player === 0 && !obe && m.type === M.SELECT_IDLECMD) {
      chosen = pick(72537897, 'activate');
      assert(chosen, 'Obedience offered');
      obe = true;
    } else if (m.player === 1 && obe && !maxx && m.type === M.SELECT_CHAIN) {
      chosen = pick(23434538, 'activate');
      if (chosen) maxx = true;
    }
    if (!chosen && m.type === M.SELECT_CHAIN)
      chosen = choices.find((c) => c.response?.index === null);
    if (!chosen && m.player === 0 && m.type === M.SELECT_UNSELECT_CARD && !xyz) {
      const targets = [92729410, 82888408, 22567609];
      chosen = pick(targets[selected], 'select');
      if (chosen) selected++;
    }
    if (m.player === 0 && m.type === M.SELECT_IDLECMD && field(0).length === 3 && !xyz) {
      obeCount = hand(1).length;
      assert(maxx, 'Maxx C was activated');
      assert.equal(
        obeCount,
        initialOpp,
        '3 simultaneous Special Summons count as ONE draw after Maxx C cost',
      );
      chosen = pick(39972129, 'special');
      assert(chosen, 'Sandayu offered');
      xyz = true;
    }
    if (xyz && m.player === 0 && m.type === M.SELECT_IDLECMD && field(0).includes(39972129)) {
      xyzCount = hand(1).length;
      assert.equal(xyzCount, initialOpp + 1, 'Separate Xyz summon grants a second draw');
      break;
    }
    const response = chosen?.response ?? engine.auto();
    console.log(
      n,
      state.turn,
      m.player,
      M[m.type],
      chosen ? name(chosen.code) + ' ' + chosen.label : response?.type,
      field(0).map(name),
      hand(1).length,
    );
    state = engine.respond(response);
    assert.equal(engine.errors.length, 0);
  }
  assert.equal(obeCount, initialOpp);
  assert.equal(xyzCount, initialOpp + 1);
  console.log(
    'PASS real Maxx C: simultaneous Obedience summons +1, separate Sandayu +1',
    initialOpp,
    obeCount,
    xyzCount,
  );
} finally {
  engine?.destroy();
}
