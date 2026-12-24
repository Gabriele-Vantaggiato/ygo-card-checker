import { createHash } from 'node:crypto';
import { describeAction } from './arena-actions.mjs';

// Replay only. Keep the CPU's raw decisions private; the digest verifies the ordered transcript.
export function transcriptHash() {
  const hash = createHash('sha256');
  let digest = null;
  return {
    add(message, response) {
      hash.update(
        JSON.stringify([message?.player ?? null, message?.type ?? null, response], (_key, v) =>
          typeof v === 'bigint' ? String(v) : v,
        ) + '\n',
      );
    },
    finish() {
      return (digest ??= hash.digest('hex'));
    },
  };
}
const boundedCode = (c) =>
  Number.isSafeInteger(c?.code) && c.code > 0 && c.code <= 0xffffffff ? c.code : null;
const finite = (x, otherwise = null) => (Number.isFinite(x) ? Number(x) : otherwise);
const faceup = (c) => !!(Number(c?.position ?? 0) & 5);
function fieldCard(c, visible) {
  if (!c) return null;
  return {
    code: visible ? boundedCode(c) : null,
    position: finite(c.position, 0),
    atk: visible ? finite(c.attack) : null,
    def: visible ? finite(c.defense) : null,
  };
}
export function replayView(engine, state, seat, api) {
  const L = api.OcgLocation;
  const query = (owner, zone) => engine.query(owner, zone).slice(0, 90);
  const count = (v) => (typeof v === 'number' ? v : Array.isArray(v) ? v.length : 0);
  const makePlayer = (owner) => {
    const own = owner === seat,
      p = state.players[owner];
    return {
      handCount: count(p.hand),
      deckCount: count(p.deck),
      extraCount: count(p.extra),
      ...(own ? { hand: query(owner, L.HAND).filter(Boolean).map(boundedCode) } : {}),
      monsters: query(owner, L.MZONE)
        .slice(0, 7)
        .map((c) => fieldCard(c, own || faceup(c))),
      spells: query(owner, L.SZONE)
        .slice(0, 8)
        .map((c) => fieldCard(c, own || faceup(c))),
      grave: query(owner, L.GRAVE).filter(Boolean).map(boundedCode),
      banished: query(owner, L.REMOVED)
        .filter(Boolean)
        .map((c) => (own || faceup(c) ? boundedCode(c) : null)),
    };
  };
  const read = () => ({
    turn: state.turn,
    phase: String(state.phase).slice(0, 20),
    player: state.player,
    lp: state.lp ? [...state.lp] : null,
    own: makePlayer(seat),
    enemy: makePlayer(1 - seat),
  });
  // Read only from the tested player's perspective where supported.
  return engine.viewedBy ? engine.viewedBy(seat, read) : read();
}
export function actionDescriptor(message, response, api) {
  const allowed = new Set([
    'summon',
    'special',
    'position',
    'set-monster',
    'set-spell',
    'activate',
    'phase',
    'attack',
    'place',
    'select',
    'unselect',
    'confirm',
    'other',
  ]);
  const action = describeAction(message, response, api, message?.player).action;
  // Never expose option labels, selected IDs, addresses or raw prompt/response.
  return {
    actor: message?.player === 0 || message?.player === 1 ? message.player : null,
    prompt: String(api.OcgMessageType[message?.type] ?? message?.type ?? '').slice(0, 40),
    action: allowed.has(action) ? action : 'other',
  };
}
export function createReplayRecorder(engine, seat, api, goalId) {
  const first = [],
    last = [];
  let goalFrame = null,
    total = 0,
    captureError = null,
    previous = '',
    lastDecision = -1;
  function capture(state, decision, action, force = false) {
    try {
      const view = replayView(engine, state, seat, api);
      const key = JSON.stringify(view);
      if (lastDecision === decision || (!force && key === previous)) return;
      lastDecision = decision;
      previous = key;
      const frame = {
        decision,
        actor: action?.actor ?? null,
        action: action?.action ?? (decision === 0 ? 'start' : 'other'),
        prompt: action?.prompt ?? '',
        ...view,
      };
      if (
        goalId &&
        goalFrame === null &&
        view.own.monsters.some((c) => c?.code === goalId && faceup(c))
      )
        goalFrame = frame;
      if (first.length < 160) first.push(frame);
      else {
        last.push(frame);
        if (last.length > 60) last.shift();
      }
      total++;
    } catch {
      captureError = 'State projection failed';
    }
  }
  return {
    capture,
    finish() {
      const frames = [...first, ...last];
      if (goalFrame && !frames.some((f) => f.decision === goalFrame.decision))
        frames.push(goalFrame);
      frames.sort((a, b) => a.decision - b.decision);
      return {
        schema: 1,
        source: 'edopro-observed-state',
        seat,
        frames,
        totalObservedFrames: total,
        omittedFrames: Math.max(0, total - frames.length),
        ...(captureError ? { captureError } : {}),
      };
    },
  };
}
