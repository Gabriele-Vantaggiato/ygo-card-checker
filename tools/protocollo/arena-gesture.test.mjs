import test from 'node:test';
import assert from 'node:assert/strict';
import { describeAction } from '../rogue-duel/arena-actions.mjs';
import {
  cardActions,
  dropActions,
  placeAction,
  decodeAddress,
} from '../../src/app/features/protocollo/arena-interaction.ts';
const api = {
  OcgResponseType: { SELECT_IDLECMD: 1, SELECT_PLACE: 10, SELECT_BATTLECMD: 0, SELECT_CHAIN: 8 },
  OcgLocation: { HAND: 2, MZONE: 4, SZONE: 8 },
};
test('physical duplicate cards map to their specific core action and target zone', () => {
  const source = { owner: 0, zone: 'HAND', sequence: 1 },
    target = { owner: 0, zone: 'MZONE', sequence: 3 };
  const message = {
    summons: [
      { code: 12, controller: 0, location: 2, sequence: 0 },
      { code: 12, controller: 0, location: 2, sequence: 1 },
    ],
    monster_sets: [{ code: 12, controller: 0, location: 2, sequence: 1 }],
  };
  const options = [
    { id: 0, ...describeAction(message, { type: 1, action: 0, index: 0 }, api, 0) },
    { id: 1, ...describeAction(message, { type: 1, action: 0, index: 1 }, api, 0) },
    { id: 2, ...describeAction(message, { type: 1, action: 3, index: 0 }, api, 0) },
  ];
  assert.deepEqual(
    cardActions(options, source).map((o) => o.id),
    [1, 2],
  );
  assert.deepEqual(
    dropActions(options, source, target).map((o) => o.id),
    [1, 2],
  );
  assert.equal(dropActions(options, source, { ...target, owner: 1 }).length, 0);
  assert.equal(dropActions(options, source, { ...target, zone: 'SZONE' }).length, 0);
  const place = {
    id: 3,
    ...describeAction({}, { type: 10, places: [{ player: 0, location: 4, sequence: 3 }] }, api, 0),
  };
  assert.equal(placeAction([place], target).id, 3);
  assert.equal(placeAction([place], { ...target, sequence: 2 }), undefined);
  assert.deepEqual(decodeAddress('0:MZONE:3'), target);
  assert.equal(decodeAddress('0:MZONE:9'), null);
});
