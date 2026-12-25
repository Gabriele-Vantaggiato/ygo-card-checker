/** Exact, conservative PSCT/Lua intersection. Never execute Lua or concatenate OR predicates. */
export type ResourceZone = 'hand' | 'grave';
export type AttributeCost = { attribute: string; count: number };
export type SelfResourceRoute = {
  origin: ResourceZone;
  from: ResourceZone;
  action: 'banish' | 'send';
  costs: AttributeCost[];
  procedure: 'ignition' | 'summon';
};
export type RelativeTributeRoute = { family: string; races: string[]; bonus: number };
export type SummonRouteFacts = {
  self?: SelfResourceRoute[];
  graveCount?: {
    count: number;
    exact: boolean;
    distinct: boolean;
    attribute?: string;
    race?: string;
    family?: string;
  };
  tribute?: RelativeTributeRoute;
  namedTribute?: { name: string; count: number };
  namedFieldCost?: string;
  fieldAlias?: string;
  normalSearch?: string[];
  deniesSet?: boolean;
  requiresSpellSet?: boolean;
  deniesSummon?: boolean;
  allowSpecial?: string[];
  forbidSpecial?: string[];
  noSpecial?: boolean;
  handSendRace?: string;
  deckSend?: boolean;
  exclusiveSummon?: boolean;
  protectsSpellTrap?: boolean;
  banishReturn?: boolean;
  mill?: boolean;
};
type Callback = {
  calls?: readonly string[];
  zones?: readonly string[];
  filters?: readonly string[];
};
type IndexedEffect = {
  event?: readonly string[];
  range?: readonly string[];
  condition?: Callback;
  cost?: Callback;
  target?: Callback;
  operation?: Callback;
};
const ATTR = 'DARK|LIGHT|WIND|WATER|FIRE|EARTH|DIVINE';
const zone = (v: string): ResourceZone => (v.toLowerCase() === 'hand' ? 'hand' : 'grave');
const key = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const loc = (v: ResourceZone) => (v === 'hand' ? 'LOCATION_HAND' : 'LOCATION_GRAVE');
const hasCall = (e: IndexedEffect, c: string) =>
  [e.condition, e.cost, e.target, e.operation].some((x) => x?.calls?.includes(c));
const hasEvent = (e: IndexedEffect, k: string) => e.event?.includes(k) === true;
function costParts(text: string): AttributeCost[] | null {
  const parts = text.trim().split(/\s+and\s+/i),
    result = new Map<string, number>();
  for (const p of parts) {
    const m = p.trim().match(new RegExp('^(\\d+) (' + ATTR + ')(?: monsters?)?$', 'i'));
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 3) return null;
    const a = m[2].toUpperCase();
    result.set(a, (result.get(a) ?? 0) + Number(m[1]));
  }
  if (!result.size || [...result.values()].reduce((a, b) => a + b, 0) > 4) return null;
  return [...result].map(([attribute, count]) => ({ attribute, count }));
}
export function identifySummonRoutes(
  text: string,
  effects: readonly IndexedEffect[],
): SummonRouteFacts {
  const d = text
    .replace(/Graveyard/gi, 'GY')
    .replace(/removing from play/gi, 'banishing')
    .replace(/remove from play/gi, 'banish');
  const self: SelfResourceRoute[] = [];
  function add(
    origin: ResourceZone,
    from: ResourceZone,
    action: 'banish' | 'send',
    raw: string,
    procedure: SelfResourceRoute['procedure'],
  ) {
    const costs = costParts(raw);
    if (!costs) return;
    const verified = effects.some((e) => {
      const c = [e.condition, e.cost, e.target, e.operation],
        z = c.flatMap((x) => x?.zones ?? []),
        f = c.flatMap((x) => x?.filters ?? []);
      const proc = hasEvent(e, 'EFFECT_SPSUMMON_PROC');
      return (
        e.range?.includes(loc(origin)) &&
        z.includes(loc(from)) &&
        costs.every((x) => f.includes('ATTRIBUTE_' + x.attribute)) &&
        hasCall(e, action === 'banish' ? 'Remove' : 'SendtoGrave') &&
        (procedure === 'summon' ? proc : !proc && hasCall(e, 'SpecialSummon'))
      );
    });
    if (!verified) return;
    const route = { origin, from, action, costs, procedure };
    if (!self.some((x) => JSON.stringify(x) === JSON.stringify(route))) self.push(route);
  }
  // Procedural self-summon, including historical "can only be Special Summoned" wording.
  const proc =
    /(?:You can Special Summon this card|(?:This card )?(?:Must first be|Must be|can only be|can be) Special Summoned)(?:\s*\(from your (hand|GY)\))? by (banishing|sending) ([^.;:]{1,120}?) (?:from|in) your (hand|GY)( to the GY)?(?=[.;\r\n]|$)/gi;
  for (const m of d.matchAll(proc)) {
    const action = m[2].toLowerCase() === 'sending' ? 'send' : 'banish';
    if (action === 'send' && !m[5]) continue;
    add(zone(m[1] ?? 'hand'), zone(m[4]), action, m[3], 'summon');
  }
  // An ignition cost is a distinct route. Explicit origin is required.
  const ign =
    /(?:If this card is in your (hand|GY):\s*)?You can (banish|send) ([^.;:]{1,120}?) from your (hand|GY)( to the GY)?;\s*Special Summon this card(?: from your (hand|GY))?(?=[.,;\r\n]|$)/gi;
  for (const m of d.matchAll(ign)) {
    const origin = m[1] ?? m[6],
      action = m[2].toLowerCase() === 'send' ? 'send' : 'banish';
    if (!origin || (m[1] && m[6] && zone(m[1]) !== zone(m[6])) || (action === 'send' && !m[5]))
      continue;
    add(zone(origin), zone(m[4]), action, m[3], 'ignition');
  }
  // A graveyard population is a condition, not a banishing cost. Exact counts
  // are fragile when extra mills or banish effects change the count.
  const countText = d.match(
    /(?:Must (?:first )?be Special Summoned \(from your hand\) by having|If you have) (exactly )?(\d+)( or more)? (?:(["][^"]+["]|[A-Za-z\-]+(?: [A-Za-z\-]+)?) )?monsters?( with different names)? in your GY(?:\.|, you can Special Summon this card \(from your hand\)\.)/i,
  );
  let graveCount: SummonRouteFacts['graveCount'];
  if (
    countText &&
    effects.some(
      (e) =>
        hasEvent(e, 'EFFECT_SPSUMMON_PROC') &&
        e.range?.includes('LOCATION_HAND') &&
        e.condition?.zones?.includes('LOCATION_GRAVE'),
    )
  ) {
    const [_, exact, n, more, filter, distinct] = countText,
      count = Number(n);
    const attribute =
      filter && new RegExp('^(' + ATTR + ')$', 'i').test(filter) ? filter.toUpperCase() : undefined;
    const family = filter?.startsWith('"') ? key(filter.slice(1, -1)) : undefined;
    const race = filter && !family && !attribute ? key(filter.replace(/-Type$/i, '')) : undefined;
    const verified = effects.some((e) => {
      if (
        !hasEvent(e, 'EFFECT_SPSUMMON_PROC') ||
        !e.range?.includes('LOCATION_HAND') ||
        !e.condition?.zones?.includes('LOCATION_GRAVE')
      )
        return false;
      const f = e.condition?.filters ?? [];
      return attribute
        ? f.includes('ATTRIBUTE_' + attribute)
        : race
          ? f.includes('RACE_' + race.toUpperCase().replace(/[- ]/g, ''))
          : !!family || f.includes('TYPE_MONSTER');
    });
    if (count >= 1 && count <= 10 && verified && (exact || more || distinct))
      graveCount = {
        count,
        exact: !!exact,
        distinct: !!distinct,
        ...(attribute ? { attribute } : {}),
        ...(race ? { race } : {}),
        ...(family ? { family } : {}),
      };
  }
  // Relative level is not a fixed Level 4 rush; match the printed tribute family and
  // level offset against actual physical cards in candidate lists.
  const r = d.match(
    /Activate this card by Tributing 1 face-up "([^"]+)" monster;\s*Special Summon 1 ([A-Za-z ,\-]+) monster from your hand or Deck whose Level is less than or equal to the Level the Tributed monster had on the field \+(\d+)\./i,
  );
  const tribute =
    r &&
    effects.some(
      (e) =>
        hasCall(e, 'Release') && (hasCall(e, 'SpecialSummon') || hasCall(e, 'SpecialSummonStep')),
    )
      ? {
          family: key(r[1]),
          races: r[2]
            .split(/,\s*|\s+or\s+/i)
            .map((x) => key(x.replace(/^or\s+/i, '')))
            .filter(Boolean),
          bonus: Number(r[3]),
        }
      : undefined;
  const normalSearch = [
    ...d.matchAll(
      /When this card is Normal Summoned:\s*You can add 1 "([^"]+)" card from your Deck to your hand\./gi,
    ),
  ]
    .filter(() =>
      effects.some((e) => hasEvent(e, 'EVENT_SUMMON_SUCCESS') && hasCall(e, 'SendtoHand')),
    )
    .map((m) => key(m[1]));
  const deniesSet =
    /Your opponent cannot Set (?:any )?cards(?: on the field)?\./i.test(d) &&
    effects.some((e) => hasEvent(e, 'EFFECT_CANNOT_SSET')) &&
    effects.some((e) => hasEvent(e, 'EFFECT_CANNOT_MSET'));
  const requiresSpellSet =
    /Both players must Set Spell Cards before activating them/i.test(d) &&
    effects.some((e) => hasEvent(e, 'EFFECT_CANNOT_ACTIVATE'));
  const deniesSummon =
    /Neither player can Summon monsters\./i.test(d) &&
    effects.some((e) => hasEvent(e, 'EFFECT_CANNOT_SUMMON')) &&
    effects.some((e) => hasEvent(e, 'EFFECT_CANNOT_SPECIAL_SUMMON')) &&
    effects.some((e) => hasEvent(e, 'EFFECT_CANNOT_FLIP_SUMMON'));
  const staticSpecial = effects.filter(
    (e) =>
      (hasEvent(e, 'EFFECT_CANNOT_SPECIAL_SUMMON') && e.range?.includes('LOCATION_MZONE')) ||
      (hasEvent(e, 'EFFECT_CANNOT_SPECIAL_SUMMON') && e.range?.includes('LOCATION_SZONE')),
  );
  const allowance = d.match(
    new RegExp('No monsters can be Special Summoned, except for (' + ATTR + ') monsters', 'i'),
  );
  const prohibition = d.match(
    new RegExp(
      'Neither player can Special Summon (' + ATTR + ') (?:or (' + ATTR + ') )?monsters',
      'i',
    ),
  );
  const allowSpecial =
    allowance &&
    staticSpecial.some((e) =>
      e.target?.filters?.includes('ATTRIBUTE_' + allowance[1].toUpperCase()),
    )
      ? [allowance[1].toUpperCase()]
      : undefined;
  const forbidSpecial =
    prohibition &&
    staticSpecial.some((e) =>
      e.target?.filters?.includes('ATTRIBUTE_' + prohibition[1].toUpperCase()),
    )
      ? prohibition
          .slice(1)
          .filter(Boolean)
          .map((a) => a.toUpperCase())
      : undefined;
  const noSpecial =
    staticSpecial.length > 0 && /Neither player can (?:Special )?Summon monsters\./i.test(d);
  const sendRace = d.match(
    /send this card and 1 other ([A-Za-z\- ]+) monster from your hand to the GY/i,
  );
  const handSendRace =
    sendRace &&
    effects.some(
      (e) =>
        e.cost?.calls?.includes('SendtoGrave') &&
        e.cost?.zones?.includes('LOCATION_HAND') &&
        e.cost?.filters?.includes('RACE_' + key(sendRace[1]).toUpperCase().replace(/[- ]/g, '')),
    )
      ? key(sendRace[1])
      : undefined;
  // Only a direct printed send is an access path; targeting a monster already on
  // a board to mill another copy is not first access (Next to be Lost).
  const directSend = d.match(
    /(?:^|[.:;]\s*)(?:You can )?send 1 (?:Level \d+ or lower )?(?:(?:[A-Za-z-]+(?: [A-Za-z-]+)?) )?monster from your Deck to (?:the |your )?GY(?=[.,;]|$)/i,
  );
  const deckSend =
    !!directSend &&
    !/target 1 face-up monster you control[^.]*send[^.]*from your Deck|with the same name as that target/i.test(
      d,
    ) &&
    effects.some(
      (e) =>
        e.operation?.calls?.includes('SendtoGrave') &&
        [e.target, e.operation].some((x) => x?.zones?.includes('LOCATION_DECK')),
    );
  const named = d.match(
    /(?:cannot be Special Summoned except by|Must (?:first )?be Special Summoned(?: \(from your hand\))? by) Tributing (\d+) "([^"]+)"(?=[.;]|$)/i,
  );
  const namedTribute =
    named &&
    effects.some(
      (e) =>
        hasEvent(e, 'EFFECT_SPSUMMON_PROC') &&
        e.range?.includes('LOCATION_HAND') &&
        e.operation?.calls?.includes('Release'),
    )
      ? { count: Number(named[1]), name: named[2] }
      : undefined;
  const fieldCost = d.match(
    /(?:You can |^|[.:;]\s*)send (?:1 )?(?:face-up )?"([^"]+)" you control to (?:the |your )?GY/i,
  );
  const namedFieldCost =
    fieldCost &&
    effects.some(
      (e) =>
        e.cost?.calls?.includes('SendtoGrave') &&
        e.cost?.zones?.some((z) =>
          ['LOCATION_ONFIELD', 'LOCATION_FZONE', 'LOCATION_SZONE'].includes(z),
        ),
    )
      ? fieldCost[1]
      : undefined;
  const alias = d.match(/^While this card is on the field, this card's name becomes "([^"]+)"\./i);
  const fieldAlias = alias?.[1];
  const exclusiveSummon =
    /Must be Special Summoned|can only be Special Summoned|cannot be Special Summoned except by|must be Special Summoned by/i.test(
      d,
    ) &&
    !/Must first be Special Summoned/i.test(d) &&
    effects.some((e) => hasEvent(e, 'EFFECT_SPSUMMON_PROC'));
  const protectsSpellTrap =
    (/target 1 face-up monster on the field[^.]{0,180}unaffected by the effects of other Spells\/Traps/i.test(
      d,
    ) &&
      effects.some(
        (e) =>
          e.operation?.calls?.includes('RegisterEffect') || hasEvent(e, 'EFFECT_IMMUNE_EFFECT'),
      )) ||
    (/When your opponent activates a Spell\/Trap Card:[^.]{0,180}negate the Spell\/Trap activation/i.test(
      d,
    ) &&
      effects.some((e) => hasCall(e, 'NegateActivation')));
  const banishReturn =
    /if this card is currently banished, and was banished this turn:\s*Special Summon it/i.test(
      d,
    ) && effects.some((e) => e.range?.includes('LOCATION_REMOVED') && hasCall(e, 'SpecialSummon'));
  const mill =
    /(?:send|sending)[^.;:]{0,80}(?:cards?|monsters?) (?:from the top of your Deck|of your Deck) to (?:the |your )?GY/i.test(
      d,
    ) && effects.some((e) => hasCall(e, 'DiscardDeck') || hasCall(e, 'SendtoGrave'));
  return {
    ...(self.length ? { self } : {}),
    ...(graveCount ? { graveCount } : {}),
    ...(tribute ? { tribute } : {}),
    ...(namedTribute ? { namedTribute } : {}),
    ...(namedFieldCost ? { namedFieldCost } : {}),
    ...(fieldAlias ? { fieldAlias } : {}),
    ...(normalSearch.length ? { normalSearch } : {}),
    ...(deniesSet ? { deniesSet } : {}),
    ...(requiresSpellSet ? { requiresSpellSet } : {}),
    ...(deniesSummon ? { deniesSummon } : {}),
    ...(allowSpecial ? { allowSpecial } : {}),
    ...(forbidSpecial ? { forbidSpecial } : {}),
    ...(noSpecial ? { noSpecial } : {}),
    ...(handSendRace ? { handSendRace } : {}),
    ...(deckSend ? { deckSend } : {}),
    ...(exclusiveSummon ? { exclusiveSummon } : {}),
    ...(protectsSpellTrap ? { protectsSpellTrap } : {}),
    ...(banishReturn ? { banishReturn } : {}),
    ...(mill ? { mill } : {}),
  };
}
