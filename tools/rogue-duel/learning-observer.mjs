import { bag } from './learning-counts.mjs';

// Observations, not causal judgments. Never inspect the opposing hidden hand or deck order.
export function createLearningObserver(engine, seat, api, main) {
  const valid = new Set(main);
  const seen = new Set(),
    moved = new Set(),
    retained = new Set();
  let opening = [],
    previous = new Map(),
    turnStart = null,
    hadBoard = false;
  let lostBoard = false,
    rebuilt = false,
    emptyOwnTurns = 0,
    ownTurns = 0,
    error = false;
  let lastTurn = null,
    lastPlayer = null,
    lastBoard = 0;
  function capture(state) {
    if (error) return;
    try {
      const read = () => ({
        hand: engine
          .query(seat, api.OcgLocation.HAND)
          .filter((c) => valid.has(c?.code))
          .map((c) => c.code),
        board: engine.query(seat, api.OcgLocation.MZONE).filter(Boolean).length,
      });
      const { hand, board } = engine.viewedBy ? engine.viewedBy(seat, read) : read();
      const now = bag(hand);
      if (lastTurn === null) opening = [...hand];
      for (const id of now.keys()) seen.add(id);
      for (const [id, count] of previous) if ((now.get(id) ?? 0) < count) moved.add(id);
      if (lastTurn !== state.turn || lastPlayer !== state.player) {
        if (lastPlayer === seat && turnStart) {
          ownTurns++;
          if (!lastBoard) emptyOwnTurns++;
          for (const [id, n] of turnStart) if ((previous.get(id) ?? 0) >= n) retained.add(id);
        }
        turnStart = state.player === seat ? now : null;
      }
      if (lastBoard > 0 && board === 0 && state.player !== seat) lostBoard = true;
      if (lostBoard && board > 0 && state.player === seat) rebuilt = true;
      previous = now;
      lastTurn = state.turn;
      lastPlayer = state.player;
      lastBoard = board;
    } catch {
      error = true;
    }
  }
  return {
    capture,
    finish() {
      if (error || lastTurn === null || !opening.length) return null;
      const ordered = (s) => [...s].sort((a, b) => a - b);
      return {
        version: 1,
        opening,
        seen: ordered(seen),
        leftHand: ordered(moved),
        retained: ordered(retained),
        ownTurns,
        emptyOwnTurns,
        lostBoard,
        rebuilt,
      };
    },
  };
}
