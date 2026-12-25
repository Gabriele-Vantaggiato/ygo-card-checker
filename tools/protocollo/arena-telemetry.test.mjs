import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createArenaTelemetry,
  exactEffectText,
  publicIdentity,
} from '../rogue-duel/arena-telemetry.mjs';
import { createPrompt } from '../rogue-duel/arena-view.mjs';
const api = {
  OcgMessageType: {
    HINT: 2,
    CHAINING: 70,
    CHAINED: 71,
    CHAIN_SOLVING: 72,
    CHAIN_SOLVED: 73,
    CHAIN_END: 74,
    CHAIN_NEGATED: 75,
    CHAIN_DISABLED: 76,
    NEW_TURN: 40,
    NEW_PHASE: 41,
    SELECT_BATTLECMD: 10,
    SELECT_IDLECMD: 11,
    SELECT_EFFECTYN: 12,
    SELECT_YESNO: 13,
    SELECT_OPTION: 14,
    SELECT_CARD: 15,
    SELECT_CHAIN: 16,
    SELECT_PLACE: 18,
    SELECT_UNSELECT_CARD: 26,
    ANNOUNCE_CARD: 142,
  },
  OcgResponseType: {
    SELECT_IDLECMD: 11,
    SELECT_BATTLECMD: 10,
    SELECT_EFFECTYN: 12,
    SELECT_CARD: 15,
    SELECT_CHAIN: 16,
    SELECT_PLACE: 18,
    SELECT_UNSELECT_CARD: 26,
  },
  OcgLocation: { DECK: 1, HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, REMOVED: 32, EXTRA: 64 },
};
const M = api.OcgMessageType,
  R = api.OcgResponseType;
const cards = new Map([
  [12, { strings: ['Effect A', 'Effect B'] }],
  [34, { strings: ['Effect C'] }],
]);
const view = {
  own: { monsters: [{ code: 12, sequence: 0 }] },
  enemy: {
    monsters: [
      { code: 12, sequence: 0 },
      { code: null, sequence: 1 },
    ],
    spells: [],
    banished: [],
  },
};
const ownCard = {
  code: 12,
  controller: 0,
  location: 4,
  sequence: 0,
  description: (12n << 20n) + 1n,
};
const chain = (number, code, controller) => ({
  type: M.CHAINING,
  code,
  controller,
  triggering_controller: controller,
  location: 4,
  sequence: 0,
  description: BigInt(code) << 20n,
  chain_size: number,
});
const prompt = (type = M.SELECT_CARD) => ({ type, player: 0 });

test('numbered public chain follows observed resolution and keeps last chain without inventing outcomes', () => {
  const t = createArenaTelemetry(api, 0, cards);
  t.observe(chain(1, 12, 0));
  t.observe({ type: M.CHAINED, chain_size: 1 });
  t.observe(chain(2, 34, 1));
  assert.deepEqual(
    t.snapshot().links.map((x) => [x.number, x.player, x.status]),
    [
      [1, 0, 'pending'],
      [2, 1, 'pending'],
    ],
  );
  t.observe({ type: M.CHAINED, chain_size: 2 });
  assert.equal(t.promptSource(prompt(M.SELECT_CHAIN), view), null);
  t.observe({ type: M.CHAIN_SOLVING, chain_size: 2 });
  assert.equal(t.promptSource(prompt(), view).code, 34);
  assert.equal(t.snapshot().links[1].status, 'resolving');
  const immutable = t.snapshot();
  t.observe({ type: M.CHAIN_SOLVED, chain_size: 2 });
  assert.equal(immutable.links[1].status, 'resolving');
  t.observe({ type: M.CHAIN_NEGATED, chain_size: 1 });
  t.observe({ type: M.CHAIN_SOLVED, chain_size: 1 });
  t.observe({ type: M.CHAIN_END });
  assert.deepEqual(
    t.snapshot().links.map((x) => x.status),
    ['negated', 'resolved'],
  );
  assert.equal(t.snapshot().active, false);
  assert.equal(t.promptSource(prompt(), view), null);
  t.observe(chain(1, 12, 0));
  assert.equal(t.snapshot().id, 2);
  t.observe({ type: M.CHAIN_END });
  assert.equal(t.snapshot().links[0].status, 'unknown');
});

test('effect source uses only own exact offers, chain messages and directed forced-source hints', () => {
  const t = createArenaTelemetry(api, 0, cards);
  assert.equal(exactEffectText(12, 12n << 20n, cards), 'Effect A');
  assert.equal(exactEffectText(12, (12n << 4n) + 1n, cards), 'Effect B');
  assert.equal(exactEffectText(34, 12n << 20n, cards), null);
  const yn = { ...prompt(M.SELECT_EFFECTYN), ...ownCard };
  assert.equal(t.promptSource(yn, view).effectText, 'Effect B');
  t.beforeResponse(yn, { type: R.SELECT_EFFECTYN, yes: true }, view);
  assert.equal(t.promptSource(prompt(M.SELECT_PLACE), view).kind, 'chosen');
  t.observe({ type: M.SELECT_IDLECMD, player: 0 });
  assert.equal(t.promptSource(prompt(), view), null);
  t.observe({ type: M.HINT, hint_type: 2, hint: 3500000000012n, player: 1 });
  assert.equal(t.promptSource(prompt(), view), null);
  t.observe({ type: M.HINT, hint_type: 2, hint: 3500000000012n, player: 0 });
  assert.equal(t.promptSource(prompt(), view).kind, 'mandatory');
  t.observe({ type: M.NEW_PHASE });
  assert.equal(t.promptSource(prompt(), view), null);
});

test('visibility is by physical location, not by sharing an already visible passcode', () => {
  const hidden = { code: 12, controller: 1, location: 4, sequence: 1, position: 8 };
  assert.equal(publicIdentity(hidden, api, 0, view), null);
  assert.equal(publicIdentity({ ...hidden, sequence: 0, position: undefined }, api, 0, view), 12);
  assert.equal(publicIdentity({ ...hidden, location: 2 }, api, 0, view), null);
  assert.equal(publicIdentity({ ...hidden, location: 64, position: 1 }, api, 0, view), null);
  const pending = {
    type: M.SELECT_UNSELECT_CARD,
    player: 0,
    min: 1,
    select_cards: [hidden, { code: 34, controller: 0, location: 1, sequence: 5 }],
  };
  const engine = {
    pending,
    choices: () =>
      pending.select_cards.map((c, i) => ({
        code: c.code,
        label: 'Secret card ' + c.code,
        response: { type: R.SELECT_UNSELECT_CARD, index: i },
      })),
  };
  const p = createPrompt(engine, api, 0, view, 1, String);
  const hiddenOption = p.public.options.find((x) => x.id === 0);
  assert.equal(hiddenOption.code, null);
  assert.doesNotMatch(hiddenOption.label, /Secret|12/);
  assert.equal(p.public.options.find((x) => x.id === 1).source, undefined);
  assert.equal(p.public.options.find((x) => x.id === 1).code, 34);
  assert.equal(p.resolve({ serial: 1, kind: 'option', id: 1 }).index, 1);
});

test('two effects on one physical card retain distinct core description and exact offered response', () => {
  const activations = [{ ...ownCard, description: 12n << 20n }, ownCard];
  const pending = { type: M.SELECT_IDLECMD, player: 0, activates: activations };
  const engine = {
    pending,
    choices: () =>
      activations.map((c, i) => ({
        code: c.code,
        label: 'Activate · Card',
        response: { type: R.SELECT_IDLECMD, action: 5, index: i },
      })),
  };
  const p = createPrompt(engine, api, 0, view, 2, String, undefined, cards);
  assert.deepEqual(
    p.public.options.map((x) => x.effectText),
    ['Effect A', 'Effect B'],
  );
  assert.equal(p.resolve({ serial: 2, kind: 'option', id: 1 }).index, 1);
});

import {
  arenaScenarioParams,
  parseArenaScenario,
} from '../../src/app/features/protocollo/arena-scenario.ts';
test('scenario only shares initial legal physical hand and exact seed, seat, opponent and CPU', () => {
  const deck = { main: [12, 12, 34, 56, 78, 90], extra: [], side: [] };
  const scenario = {
    seed: 0xffffffff,
    seat: 0,
    cpu: 'hat-v1',
    opponent: 'ref',
    opening: [...deck.main],
  };
  const params = new URLSearchParams(arenaScenarioParams(scenario));
  assert.deepEqual(parseArenaScenario(params, deck, ['ref']), scenario);
  params.set('opening', '12,12,12,34,56,78');
  assert.equal(parseArenaScenario(params, deck, ['ref']), null);
  params.set('opening', '');
  params.set('opponent', 'external');
  assert.equal(parseArenaScenario(params, deck, ['ref']), null);
  params.set('opponent', 'ref');
  params.set('seed', '4294967296');
  assert.equal(parseArenaScenario(params, deck, ['ref']), null);
});
