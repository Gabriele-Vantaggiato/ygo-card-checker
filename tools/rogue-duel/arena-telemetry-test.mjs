import assert from 'node:assert/strict';
import { ArenaSessions } from './arena-sessions.mjs';
import { read, asset, defaultEngine } from './common.mjs';

// Run against an authorized installed engine, or the user's adapted mobile runtime via ROGUE_DUEL_ENGINE.
// This is an ordinary seeded duel, not the fixed-opening feature restricted to native 0.2.67.
const decks = read(asset('deck-roulette/hat.json')).decks;
const arena = new ArenaSessions(process.env.ROGUE_DUEL_ENGINE || defaultEngine());
let id;
try {
  const started = await arena.start({
    deck: decks.find((x) => x.id === 'formatlibrary-86929'),
    opponent: decks.find((x) => x.id === 'formatlibrary-81727'),
    seat: 0,
    seed: 64,
    cpuProfile: 'hat-v1',
  });
  id = started.id;
  let state = started.state;
  let chain = 0,
    sources = 0,
    active = 0,
    negated = 0;
  for (let i = 0; i < 80 && state.prompt && !state.finished && !state.capped; i++) {
    assert.deepEqual(state.enemy.hand, []);
    assert.deepEqual(state.enemy.extra, []);
    if (state.chain.links.length) {
      chain++;
      if (state.chain.active) active++;
      if (state.chain.links.some((l) => l.status === 'negated')) negated++;
      assert.deepEqual(
        state.chain.links.map((l) => l.number),
        state.chain.links.map((l) => l.number).sort((a, b) => a - b),
      );
      assert.ok(state.chain.links.every((l) => l.code === null || Number.isSafeInteger(l.code)));
    }
    if (state.prompt.source) {
      sources++;
      assert.ok(['offered', 'chosen', 'mandatory', 'chain'].includes(state.prompt.source.kind));
    }
    await arena.command(id, { kind: 'hint', serial: state.prompt.serial });
    state = (await arena.command(id, { kind: 'apply-hint', serial: state.prompt.serial })).state;
    if (i === 5) {
      const fork = await arena.branch(id, 2);
      assert.equal(fork.state.prompt.serial, 3);
      arena.close(fork.id);
    }
  }
  console.log({ chain, sources, active, negated, decisions: state.decisions, turn: state.turn });
  assert.ok(chain > 0, 'Observe at least one actual chain');
  assert.ok(sources > 0, 'Observe at least one exact effect source');
} finally {
  if (id) arena.close(id);
  clearInterval(arena.cleanup);
}
