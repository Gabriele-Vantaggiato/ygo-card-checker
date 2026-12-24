import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { visibleCard, createPrompt } from '../rogue-duel/arena-view.mjs';
import { safeScene } from '../rogue-duel/archive-store.mjs';

test('private opponent cards have no identity or stats', () => {
  for (const zone of ['hand', 'extra', 'monsters', 'spells', 'banished']) {
    const card = visibleCard({ code: 123, position: 8, attack: 999, defense: 444 }, 1, 0, zone);
    assert.equal(card.code, null);
    assert.equal(card.attack, null);
    assert.equal(card.defense, null);
  }
  assert.equal(visibleCard({ code: 123, position: 1 }, 1, 0, 'monsters').code, 123);
});
test('stale, invalid and duplicate choices are rejected; never serialize core responses', () => {
  const empty = { hand: [], extra: [], grave: [], banished: [], monsters: [], spells: [] };
  const m = {
    type: 15,
    player: 0,
    min: 1,
    max: 2,
    selects: [
      { code: 12, controller: 0, location: 1 },
      { code: 34, controller: 1, location: 4, position: 8 },
    ],
  };
  const e = {
    pending: m,
    choices: () => [{ label: 'Hidden card', code: 34, response: { type: 1, index: 0 } }],
  };
  const p = createPrompt(
    e,
    {
      OcgMessageType: { SELECT_CARD: 15, 15: 'SELECT_CARD' },
      OcgResponseType: { SELECT_CARD: 5 },
      OcgLocation: { GRAVE: 16 },
    },
    0,
    { own: empty, enemy: empty },
    8,
    (id) => 'Card ' + id,
  );
  assert.equal(p.public.selection[0].code, 12);
  assert.equal(p.public.selection[1].code, null);
  assert.equal(p.public.options[0].response, undefined);
  assert.throws(() => p.resolve({ serial: 7, kind: 'option', id: 0 }), /Stale/);
  assert.throws(() => p.resolve({ serial: 8, kind: 'select', ids: [0, 0] }), /Invalid/);
  assert.throws(() => p.resolve({ serial: 8, kind: 'select', ids: [2] }), /Invalid/);
  assert.deepEqual(p.resolve({ serial: 8, kind: 'select', ids: [0, 1] }), {
    type: 5,
    indicies: [0, 1],
  });
});
test('academy fixture contains 768 deterministic nonpartial own decision drills; hidden field redacted', () => {
  const a = JSON.parse(
    fs.readFileSync(new URL('../../src/assets/data/protocollo/academy.json', import.meta.url)),
  );
  assert.equal(a.duels, 25560);
  assert.equal(a.positions, 198227);
  assert.equal(a.drills.length, 768);
  assert.equal(a.opponents.length, 12);
  assert.equal(new Set(a.drills.map((d) => d.kind)).size, 4);
  assert.ok(a.drills.every((d) => !d.partial && d.answer.startsWith('P64')));
  assert.ok(
    a.drills.every((d) =>
      d.enemy.every((c) => c.position & 5 || (c.name === null && c.attack === null)),
    ),
  );
  const masked = safeScene({
    t: 1,
    mode: 'main',
    lp: [8000, 8000],
    opp: [['SECRET', 9999, 9999, 8]],
    hand: [],
    own: [],
    next: 'P64',
  });
  assert.equal(masked.enemy[0].name, null);
  assert.equal(masked.enemy[0].attack, null);
});
