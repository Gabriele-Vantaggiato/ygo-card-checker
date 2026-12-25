import { address, offeredCard } from './arena-actions.mjs';

// Only the public chain events and own decision messages are projected. Never expose raw messages,
// target arrays, hidden cards, Lua source or guessed effect initiators.
const codeOf = (value) =>
  Number.isSafeInteger(value) && value > 0 && value <= 0xffffffff ? value : null;
const seatOf = (value) => (value === 0 || value === 1 ? value : null);
const safeText = (value) => (typeof value === 'string' ? value.trim().slice(0, 360) : '');

export function exactEffectText(cardCode, description, cards) {
  if (!codeOf(cardCode) || description === null || description === undefined) return null;
  try {
    const value = BigInt(description);
    const strings = cards.get(cardCode)?.strings;
    if (!Array.isArray(strings)) return null;
    for (const shift of [20n, 4n]) {
      if (value >> shift !== BigInt(cardCode)) continue;
      const index = Number(value & ((1n << shift) - 1n));
      const text = safeText(strings[index]);
      if (text) return text;
    }
  } catch {
    // Older runtimes can omit descriptions. Absence is preferable to a fabricated effect name.
  }
  return null;
}

export function publicIdentity(card, api, seat, view, { ownDeckCandidate = false } = {}) {
  const code = codeOf(card?.code);
  if (!code) return null;
  const location = card.location;
  const L = api.OcgLocation;
  if (card.controller === seat) return location !== L.DECK || ownDeckCandidate ? code : null;
  if (
    card.controller !== 1 - seat ||
    location === L.DECK ||
    location === L.HAND ||
    location === L.EXTRA
  )
    return null;
  if (location === L.GRAVE) return code;
  if (Number(card.position) & 5) return code;
  const zone =
    location === L.MZONE
      ? 'monsters'
      : location === L.SZONE
        ? 'spells'
        : location === L.REMOVED
          ? 'banished'
          : null;
  const visible = zone && view.enemy[zone]?.find((c) => c?.sequence === card.sequence);
  return visible?.code === code ? code : null;
}

export function createArenaTelemetry(api, seat, cards) {
  const M = api.OcgMessageType;
  let links = [],
    last = [],
    active = false,
    chainId = 0,
    selectedSource = null,
    forcedSource = null,
    building = null;
  const sourceFor = (card, code, kind, description = card?.description) => ({
    kind,
    code,
    player: seatOf(card?.controller ?? card?.player),
    ...(card && card.location !== api.OcgLocation.DECK && address(card, api, seat)
      ? { source: address(card, api, seat) }
      : {}),
    effectText: exactEffectText(code, description, cards),
  });
  function observe(message) {
    if (!message) return;
    const t = message.type;
    if (t === M.CHAINING) {
      if (!active) {
        links = [];
        active = true;
        chainId++;
      }
      const number = Number(message.chain_size);
      if (Number.isInteger(number) && number > 0 && number <= 255) {
        const source = sourceFor(message, codeOf(message.code), 'chain');
        links = links.filter((l) => l.number !== number);
        links.push({
          ...source,
          number,
          status: 'pending',
          player: seatOf(message.triggering_controller ?? message.controller),
        });
        links.sort((a, b) => a.number - b.number);
        building = links.find((l) => l.number === number);
      }
      selectedSource = forcedSource = null;
      return;
    }
    if (t === M.CHAINED) {
      building = null;
      return;
    }
    if ([M.CHAIN_SOLVING, M.CHAIN_SOLVED, M.CHAIN_NEGATED, M.CHAIN_DISABLED].includes(t)) {
      const link = links.find((l) => l.number === Number(message.chain_size));
      if (link) {
        if (t === M.CHAIN_NEGATED || t === M.CHAIN_DISABLED) link.status = 'negated';
        else if (link.status !== 'negated')
          link.status = t === M.CHAIN_SOLVING ? 'resolving' : 'resolved';
      }
      selectedSource = forcedSource = building = null;
      return;
    }
    if (t === M.CHAIN_END) {
      last = links.map((l) => ({
        ...l,
        status: l.status === 'pending' || l.status === 'resolving' ? 'unknown' : l.status,
      }));
      links = [];
      active = false;
      selectedSource = forcedSource = building = null;
      return;
    }
    if ([M.NEW_TURN, M.NEW_PHASE, M.SELECT_IDLECMD, M.SELECT_BATTLECMD].includes(t)) {
      selectedSource = forcedSource = null;
    }
    // The local runtime's explicit forced-source HINT_MESSAGE extension is addressed to its chooser.
    // Require a known card code and the player's exact seat, rather than borrowing a prior effect.
    if (t === M.HINT && message.hint_type === 2 && message.player === seat) {
      const forced = Number(message.hint) - 3500000000000;
      if (codeOf(forced) && cards.has(forced)) {
        forcedSource = { kind: 'mandatory', code: forced, player: null, effectText: null };
      }
    }
  }
  function beforeResponse(message, response, view) {
    const R = api.OcgResponseType;
    if (message?.player !== seat || !response) return;
    const isActivation =
      (response.type === R.SELECT_IDLECMD && response.action === 5) ||
      (response.type === R.SELECT_BATTLECMD && response.action === 0) ||
      (response.type === R.SELECT_CHAIN && response.index != null) ||
      (response.type === R.SELECT_EFFECTYN && response.yes);
    const card = isActivation ? offeredCard(message, response, api) : null;
    const code = publicIdentity(card, api, seat, view);
    if (code) selectedSource = sourceFor(card, code, 'chosen');
    else if (
      [R.SELECT_IDLECMD, R.SELECT_BATTLECMD, R.SELECT_CHAIN, R.SELECT_EFFECTYN].includes(
        response.type,
      )
    )
      selectedSource = null;
  }
  function promptSource(message, view) {
    if (message?.player !== seat) return null;
    if ([M.SELECT_IDLECMD, M.SELECT_BATTLECMD, M.SELECT_CHAIN].includes(message.type)) return null;
    if (message.type === M.SELECT_EFFECTYN) {
      const code = publicIdentity(message, api, seat, view);
      return code ? sourceFor(message, code, 'offered') : null;
    }
    const resolving = links.find((l) => l.status === 'resolving');
    if (resolving) return { ...resolving, kind: 'chain' };
    if (forcedSource) return { ...forcedSource };
    if (selectedSource) return { ...selectedSource };
    if (building && building.code) return { ...building, kind: 'chain' };
    return null;
  }
  function snapshot() {
    return { id: chainId, active, links: (active ? links : last).map((l) => ({ ...l })) };
  }
  return { observe, beforeResponse, promptSource, snapshot };
}
