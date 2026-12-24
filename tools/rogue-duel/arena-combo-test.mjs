import assert from 'node:assert/strict';
import { ArenaSessions } from './arena-sessions.mjs';
import { asset, read, defaultEngine } from './common.mjs';
const a = new ArenaSessions(defaultEngine());
const example = read(asset('protocollo/academy.json'));
const deck = { main: [], extra: [], side: [] };
let section = 'main';
for (const line of example.deck.split(/\r?\n/)) {
  if (line === '#main') section = 'main';
  else if (line === '#extra') section = 'extra';
  else if (line === '!side') section = 'side';
  else if (/^\d+$/.test(line)) deck[section].push(+line);
}
const opponent = read(asset('deck-roulette/hat.json')).decks[0];
const opening = [41386308, 72537897, 14087893, 22567609, 54447022, 56747793];
let id;
try {
  const started = await a.start({
    deck,
    opponent,
    opening,
    seat: 0,
    seed: 64,
    cpuProfile: 'hat-v1',
  });
  id = started.id;
  let state = started.state;
  const choose = async (option) => {
    assert.ok(option);
    state = (await a.command(id, { kind: 'option', serial: state.prompt.serial, id: option.id }))
      .state;
  };
  await choose(
    state.prompt.options.find(
      (o) => o.code === 72537897 && o.action === 'activate' && o.source?.zone === 'HAND',
    ),
  );
  await choose(
    state.prompt.options.find(
      (o) => o.destination?.zone === 'SZONE' && o.destination.sequence === 3,
    ),
  );
  assert.equal(state.prompt.type, 'SELECT_UNSELECT_CARD');
  assert.ok(state.prompt.options.some((o) => o.code === 92729410 && o.action === 'select'));
  assert.ok(
    state.prompt.options.filter((o) => o.action === 'select').every((o) => !o.source),
    'Own deck candidate order must not leak',
  );
  for (const code of [92729410, 82888408, 22567609]) {
    const option = state.prompt.options.find((o) => o.code === code && o.action === 'select');
    assert.ok(option, 'Core offers distinct Beast ' + code);
    await choose(option);
  }
  for (let i = 0; i < 20 && state.own.monsters.filter(Boolean).length < 3; i++) {
    const option =
      state.prompt?.options.find(
        (o) => o.action === 'confirm' || o.destination?.zone === 'MZONE',
      ) ?? state.prompt?.options.find((o) => o.action === 'position');
    if (option) await choose(option);
    else {
      await a.command(id, { kind: 'hint', serial: state.prompt.serial });
      state = (await a.command(id, { kind: 'apply-hint', serial: state.prompt.serial })).state;
    }
  }
  assert.equal(state.own.monsters.filter(Boolean).length, 3);
  console.log('PASS real Obedience Schooled: 3 distinct legal choices, three summons');
} finally {
  if (id) a.close(id);
  clearInterval(a.cleanup);
}
