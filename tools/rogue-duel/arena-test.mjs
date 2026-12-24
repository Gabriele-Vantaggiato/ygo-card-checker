import assert from 'node:assert/strict';
import { ArenaSessions } from './arena-sessions.mjs';
import { read, asset, defaultEngine } from './common.mjs';
import { visibleCard } from './arena-view.mjs';
const a = new ArenaSessions(defaultEngine());
const ds = read(asset('deck-roulette/hat.json')).decks;
const deck = ds.find((x) => x.id === 'formatlibrary-86929'),
  opponent = ds.find((x) => x.id === 'formatlibrary-81727');
const opening = deck.main.slice(0, 6);
assert.equal(visibleCard({ code: 123, position: 8, attack: 999 }, 1, 0, 'monsters').code, null);
assert.equal(visibleCard({ code: 123, position: 8, attack: 999 }, 1, 0, 'monsters').attack, null);
let id;
try {
  const started = await a.start({
    deck,
    opponent,
    seat: 0,
    seed: 64,
    opening,
    cpuProfile: 'hat-v1',
  });
  id = started.id;
  let state = started.state;
  console.log('Initial', JSON.stringify(state).slice(0, 500));
  assert.deepEqual(
    state.own.hand.map((c) => c.code).sort((a, b) => a - b),
    [...opening].sort((a, b) => a - b),
  );
  assert.deepEqual(state.enemy.hand, []);
  await assert.rejects(
    a.command(id, { kind: 'option', serial: state.prompt.serial - 1, id: 0 }),
    /Stale/,
  );
  await assert.rejects(
    a.command(id, { kind: 'option', serial: state.prompt.serial, id: 999 }),
    /not offered/,
  );
  const first = state.decisions;
  for (let i = 0; i < 260 && !state.finished && !state.capped; i++) {
    const { hint } = await a.command(id, { kind: 'hint', serial: state.prompt.serial });
    assert.equal(hint.serial, state.prompt.serial);
    const r = await a.command(id, { kind: 'apply-hint', serial: state.prompt.serial });
    assert.ok(r.state.decisions > state.decisions);
    state = r.state;
    if (i === 3) {
      const original = structuredClone(state);
      const branch = await a.branch(id, 2);
      assert.equal(branch.state.prompt.serial, 3);
      assert.deepEqual(a.sessions.get(id).current, original);
      a.close(branch.id);
      await assert.rejects(a.branch(id, 999), /Invalid/);
      console.log('PASS Time Lab verified branch, original unchanged');
    }
  }
  console.log(
    'Result',
    JSON.stringify({
      turn: state.turn,
      decisions: state.decisions,
      finished: state.finished,
      capped: state.capped,
    }),
  );
  assert.ok(state.decisions > first);
} finally {
  if (id) a.close(id);
  clearInterval(a.cleanup);
}
