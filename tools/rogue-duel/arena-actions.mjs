/** Convert the core's offered action to a public UI descriptor. Responses stay server-side. */
export function address(card, api, owner) {
  if (!card || !Number.isInteger(card.sequence)) return undefined;
  const zone = Object.entries(api.OcgLocation).find(
    ([key, value]) =>
      value === card.location &&
      ['HAND', 'MZONE', 'SZONE', 'GRAVE', 'REMOVED', 'EXTRA', 'DECK', 'FZONE'].includes(key),
  )?.[0];
  return zone
    ? { owner: card.controller ?? card.player ?? owner, zone, sequence: card.sequence }
    : undefined;
}
export function describeAction(message, response, api, seat) {
  if (!response) return { action: 'other' };
  const R = api.OcgResponseType;
  if (response.type === R.SELECT_IDLECMD) {
    const map = [
      ['summon', 'summons'],
      ['special', 'special_summons'],
      ['position', 'pos_changes'],
      ['set-monster', 'monster_sets'],
      ['set-spell', 'spell_sets'],
      ['activate', 'activates'],
    ];
    const rule = map[response.action];
    if (rule)
      return { action: rule[0], source: address(message[rule[1]]?.[response.index], api, seat) };
    return { action: 'phase' };
  }
  if (response.type === R.SELECT_BATTLECMD) {
    if (response.action === 0)
      return { action: 'activate', source: address(message.chains?.[response.index], api, seat) };
    if (response.action === 1)
      return { action: 'attack', source: address(message.attacks?.[response.index], api, seat) };
    return { action: 'phase' };
  }
  if (response.type === R.SELECT_CHAIN && response.index !== null)
    return { action: 'activate', source: address(message.selects?.[response.index], api, seat) };
  if (response.type === R.SELECT_PLACE && response.places?.length === 1)
    return { action: 'place', destination: address(response.places[0], api, seat) };

  if (response.type === R.SELECT_UNSELECT_CARD) {
    const selectable = message.select_cards ?? [],
      selected = message.unselect_cards ?? [];
    const index = response.index;
    if (index === null || index === undefined) return { action: 'confirm' };
    const item =
      index < selectable.length ? selectable[index] : selected[index - selectable.length];
    const action = index < selectable.length ? 'select' : 'unselect';
    return {
      action,
      source: item?.location === api.OcgLocation.DECK ? undefined : address(item, api, seat),
      ownTarget: item?.controller === seat,
    };
  }

  if (response.type === R.SELECT_POSITION) return { action: 'position' };
  return { action: 'other' };
}
