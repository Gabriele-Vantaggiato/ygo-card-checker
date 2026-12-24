import assert from 'node:assert/strict';
import { asset, read, validateJob, defaultEngine, checkEngine } from './common.mjs';
import { loadRuntime } from './runtime.mjs';
import { effectLabelSource } from './effect-labels.mjs';
import { applyEngineCompat } from './engine-compat.mjs';
import { describeAction } from './arena-actions.mjs';
const dir = process.env.ROGUE_DUEL_ENGINE || defaultEngine(),
  ds = read(asset('deck-roulette/hat.json')).decks;
const deck = ds.find((x) => x.id === 'formatlibrary-70769'),
  opponent = ds.find((x) => x.id === 'formatlibrary-86929');
const job = validateJob({ deck, opponent, games: 2 });
const { MobileDuel, shuffleCPUDeck, api, data, scripts, cards } = await loadRuntime(dir, job, {
  effectLabels: true,
  labelSource: effectLabelSource(),
});
const compat = applyEngineCompat({
  scripts,
  data,
  job,
  version: checkEngine(dir).version,
  enabled: true,
  redmdEnabled: true,
});
assert(compat.stats.applied.some((x) => x.script === 'c88264978.lua'));
const opening = [4022819, 88264978, 41620959, 3300267, 31516413, 25377819],
  rest = [...job.deck.main];
for (const id of opening) {
  let i = rest.indexOf(id);
  assert(i >= 0);
  rest.splice(i, 1);
}
const shuffled0 = [...shuffleCPUDeck(rest, 64, 0), ...opening],
  shuffled1 = shuffleCPUDeck(job.opponent.main, 64, 1);
const name = (id) => cards.get(id)?.name ?? id;
const M = api.OcgMessageType,
  R = api.OcgResponseType,
  L = api.OcgLocation;
let engine,
  state,
  step = 'shrine',
  revive = false;
try {
  engine = await new MobileDuel([...cards.values()]).init([data, compat.scripts]);
  state = engine.start(
    shuffled0,
    shuffled1,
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
  const zone = (z) =>
      engine
        .query(0, z)
        .filter(Boolean)
        .map((c) => c.code),
    hand = () => zone(L.HAND),
    field = () => zone(L.MZONE),
    gy = () => zone(L.GRAVE),
    ban = () => zone(L.REMOVED);
  assert.deepEqual(hand().sort(), opening.slice().sort());
  for (let n = 0; n < 100 && !state.finished; n++) {
    const m = engine.pending,
      choices = engine.choices(m);
    const pick = (id, action) =>
      choices.find(
        (c) =>
          c.code === id &&
          (!action || describeAction(m, c.response, api, m.player).action === action),
      );
    let chosen = null;
    if (m.player === 0 && m.type === M.SELECT_IDLECMD) {
      if (step === 'shrine') {
        chosen = pick(41620959, 'activate');
        assert(chosen, 'Dragon Shrine offered');
        step = 'send';
      } else if (step === 'send') {
        assert(gy().includes(21615956), 'Flamvell Guard reached GY');
        chosen = pick(4022819, 'summon');
        assert(chosen, 'Eset offered');
        step = 'normal';
      } else if (step === 'normal') {
        assert(field().includes(4022819));
        chosen = pick(88264978, 'special');
        assert(chosen, 'REDMD special summon offered');
        step = 'special';
      } else if (step === 'special') {
        assert(field().includes(88264978));
        assert(ban().includes(4022819), 'Eset banished for special summon');
        chosen = pick(88264978, 'activate');
        assert(chosen, 'REDMD separate revival ignition offered same turn');
        step = 'revive';
      } else if (step === 'revive') {
        assert(field().includes(88264978));
        assert(field().includes(21615956), 'REDMD revived Flamvell Guard from GY');
        assert(!gy().includes(21615956));
        assert(!pick(88264978, 'activate'), 'REDMD once-per-turn ignition not offered again');
        revive = true;
        break;
      }
    }
    if (!chosen && m.type === M.SELECT_CHAIN)
      chosen = choices.find((c) => c.response?.index === null);
    if (
      !chosen &&
      m.player === 0 &&
      (m.type === M.SELECT_UNSELECT_CARD || m.type === M.SELECT_CARD)
    ) {
      if (step === 'send' && !gy().includes(21615956)) chosen = pick(21615956);
      if (step === 'special') chosen = pick(4022819, 'select') ?? pick(4022819);
      if (step === 'revive') chosen = pick(21615956);
    }
    if (
      !chosen &&
      m.player === 0 &&
      m.type === M.SELECT_EFFECTYN &&
      step === 'send' &&
      gy().includes(21615956)
    )
      chosen = choices.find((c) => /no/i.test(c.label));
    if (!chosen && m.player === 0 && m.type === M.SELECT_CARD && m.min === 1 && m.max === 1) {
      const wanted =
        step === 'send' && !gy().includes(21615956)
          ? 21615956
          : step === 'revive'
            ? 21615956
            : step === 'special'
              ? 4022819
              : null;
      const index = m.selects?.findIndex((c) => c.code === wanted);
      if (index >= 0)
        chosen = {
          code: wanted,
          label: 'Core legal selection',
          response: { type: R.SELECT_CARD, indicies: [index] },
        };
    }
    const response = chosen?.response ?? engine.auto();
    console.log(
      n,
      step,
      state.turn,
      m.player,
      M[m.type],
      chosen ? name(chosen.code) + ' ' + chosen.label : response?.type,
      field().map(name),
      gy().map(name),
      ban().map(name),
    );
    state = engine.respond(response);
    assert.equal(engine.errors.length, 0);
  }
  assert(revive, 'Real REDMD summon/revival verified');
  console.log(
    'PASS real REDMD: Eset banished, REDMD Special Summoned, Flamvell Guard revived from GY, ignition once per turn.',
  );
} finally {
  engine?.destroy();
}
