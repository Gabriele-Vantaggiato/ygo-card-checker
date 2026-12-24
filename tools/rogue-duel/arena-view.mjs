import { address, describeAction } from './arena-actions.mjs';
/** Public view and response validation. Never serialize the raw pending message or hidden opponent cards. */
export function visibleCard(card, owner, seat, zone) {
  if (!card) return null;
  const position = Number(card.position ?? 0);
  const hidden =
    owner !== seat &&
    (zone === 'hand' ||
      zone === 'extra' ||
      ((zone === 'monsters' || zone === 'spells' || zone === 'banished') && !(position & 5)));
  return {
    code: hidden ? null : Number(card.code) || null,
    position,
    sequence: Number(card.sequence ?? 0),
    attack: hidden || !Number.isFinite(card.attack) ? null : card.attack,
    defense: hidden || !Number.isFinite(card.defense) ? null : card.defense,
  };
}
export function arenaView(engine, state, seat, api) {
  const L = api.OcgLocation;
  const publicPlayer = (owner) => {
    const query = (location, zone) =>
      engine.query(owner, location).map((c) => visibleCard(c, owner, seat, zone));
    const player = state.players[owner];
    const count = (value) => (typeof value === 'number' ? value : (value?.length ?? 0));
    return {
      monsters: query(L.MZONE, 'monsters'),
      spells: query(L.SZONE, 'spells'),
      hand: owner === seat ? query(L.HAND, 'hand').filter(Boolean) : [],
      handCount: count(player.hand),
      deckCount: count(player.deck),
      extraCount: count(player.extra),
      grave: query(L.GRAVE, 'grave').filter(Boolean),
      banished: query(L.REMOVED, 'banished').filter(Boolean),
      extra: owner === seat ? query(L.EXTRA, 'extra').filter(Boolean) : [],
    };
  };
  return {
    turn: state.turn,
    phase: String(state.phase),
    player: state.player,
    lp: state.lp,
    finished: state.finished ? { player: state.finished.player } : null,
    own: publicPlayer(seat),
    enemy: publicPlayer(1 - seat),
  };
}
const key = (r) => JSON.stringify(r, (_k, v) => (typeof v === 'bigint' ? String(v) : v));
export function createPrompt(engine, api, seat, view, serial, name) {
  const m = engine.pending,
    M = api.OcgMessageType,
    R = api.OcgResponseType;
  if (!m || m.player !== seat) return null;
  const visible = new Set(
    [
      ...view.own.hand,
      ...view.own.extra,
      ...view.own.grave,
      ...view.own.banished,
      ...view.own.monsters,
      ...view.own.spells,
      ...view.enemy.monsters,
      ...view.enemy.spells,
      ...view.enemy.grave,
      ...view.enemy.banished,
    ]
      .filter(Boolean)
      .map((c) => c.code),
  );
  const options = engine.choices(m).map((c, i) => {
    const { ownTarget, ...descriptor } = describeAction(m, c.response, api, seat);
    const code = visible.has(c.code) || ownTarget ? (c.code ?? null) : null;
    return {
      id: i,
      label: c.code && !code ? 'Offered action ' + (i + 1) : String(c.label).slice(0, 160),
      code,
      response: c.response,
      ...descriptor,
    };
  });
  const isSelection = m.type === M.SELECT_CARD && Array.isArray(m.selects);
  const selection = isSelection
    ? m.selects.map((c, i) => {
        const publicCode =
          c.controller === seat ||
          (visible.has(c.code) &&
            (c.location === api.OcgLocation.GRAVE || Boolean(c.position & 5)));
        return {
          id: i,
          code: publicCode ? c.code : null,
          label: publicCode ? name(c.code) : 'Hidden card ' + (i + 1),
          source: c.location === api.OcgLocation.DECK ? undefined : address(c, api, seat),
        };
      })
    : [];
  return {
    public: {
      serial,
      type: M[m.type] ?? String(m.type),
      options: options
        .map(({ response, ...option }) => option)
        .sort((a, b) =>
          m.type === M.SELECT_UNSELECT_CARD
            ? a.label.localeCompare(b.label) || a.id - b.id
            : a.id - b.id,
        ),
      selection: selection.slice().sort((a, b) => a.label.localeCompare(b.label) || a.id - b.id),
      selectedCount: m.type === M.SELECT_UNSELECT_CARD ? (m.unselect_cards?.length ?? 0) : 0,
      requiredCount: m.type === M.SELECT_UNSELECT_CARD ? m.min : 0,
      min: isSelection ? m.min : 0,
      max: isSelection ? m.max : 0,
    },
    resolve(command) {
      if (!command || command.serial !== serial) throw Error('Stale action');
      if (command.kind === 'option') {
        const match = options.find((o) => o.id === command.id);
        if (!match) throw Error('Action not offered by core');
        return match.response;
      }
      if (command.kind === 'select' && isSelection) {
        const ids = command.ids;
        if (
          !Array.isArray(ids) ||
          ids.length < m.min ||
          ids.length > m.max ||
          new Set(ids).size !== ids.length ||
          ids.some((i) => !Number.isInteger(i) || i < 0 || i >= selection.length)
        )
          throw Error('Invalid selection');
        return { type: R.SELECT_CARD, indicies: ids };
      }
      throw Error('Unsupported or invalid action');
    },
    hint(response) {
      const match = options.find((o) => key(o.response) === key(response));
      if (match) return { kind: 'option', id: match.id, label: match.label, serial };
      if (isSelection && response?.type === R.SELECT_CARD && Array.isArray(response.indicies))
        return {
          kind: 'select',
          ids: response.indicies,
          label: 'Select ' + response.indicies.map((i) => selection[i]?.label ?? '?').join(', '),
          serial,
        };
      return { kind: 'engine', label: 'Core legal response for advanced prompt', serial };
    },
  };
}
