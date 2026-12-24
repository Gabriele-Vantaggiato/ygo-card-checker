import type { EffectAction, EffectRole, EffectScript, EffectStep } from './effect-script-types';

export interface MdproParseResult {
  roles: EffectRole[];
  timings: string[];
  steps: EffectStep[];
  signals: string[];
}

/** Lightweight structural parse of EDOPro/MDPro card Lua (not a full Lua VM). */
export function parseMdproLua(cardId: number, name: string, lua: string): MdproParseResult {
  const signals = new Set<string>();
  const steps: EffectStep[] = [];
  const timings = new Set<string>();
  const roles = new Set<EffectRole>();

  // Hand → GY as cost only (not hand → deck, and not bare REASON_COST).
  const hasHandToGraveCost =
    /LOCATION_HAND/.test(lua) &&
    (/IsAbleToGraveAsCost/.test(lua) ||
      /DiscardHand/.test(lua) ||
      /SendtoGrave\([^)]*LOCATION_HAND/.test(lua));
  const hasGraveRange = /SetRange\(\s*LOCATION_GRAVE\s*\)/.test(lua);
  const hasSpecialSummon = /SpecialSummon|CATEGORY_SPECIAL_SUMMON/.test(lua);
  const summonsFromGrave =
    hasSpecialSummon &&
    (/LOCATION_GRAVE/.test(lua) || /IsExistingTarget\([^)]*LOCATION_GRAVE/.test(lua));
  /** Special Summons this card (handler), typically a GY ignition like Plaguespreader. */
  const summonsSelf =
    hasSpecialSummon &&
    (/SetOperationInfo\(\s*0\s*,\s*CATEGORY_SPECIAL_SUMMON\s*,\s*e:GetHandler\(\)/.test(lua) ||
      /SpecialSummon\(\s*e:GetHandler\(\)/.test(lua) ||
      /SpecialSummon\(\s*c\b/.test(lua));
  const discards = /DiscardHand|SendtoGrave\([^)]*LOCATION_HAND/.test(lua);
  // Mills from the Deck to the GY as its whole effect (Foolish Burial, Armageddon Knight,
  // Mathematician…) — a generic GY-fill enabler, not the archetype payoff a revival effect
  // later targets. Distinct from hand-to-gy costs (paid to power a DIFFERENT effect) and from
  // GY-range self-revival below, so it is detected and stepped independently of both.
  const millsFromDeck =
    /CATEGORY_TOGRAVE/.test(lua) && /SendtoGrave/.test(lua) && /LOCATION_DECK/.test(lua);

  if (hasHandToGraveCost || discards) {
    signals.add('hand_to_gy');
    signals.add('sends_to_gy');
    roles.add('extender');
    timings.add('activate');
  }

  if (millsFromDeck) {
    signals.add('sends_to_gy');
    signals.add('mills_deck');
    roles.add('engine');
    timings.add('trigger');
    steps.push({
      id: 'mdpro-deck-mill',
      when: 'trigger',
      actions: [
        { op: 'mill', from: 'deck', to: 'gy', filter: extractRaceFilter(lua) ?? undefined, qty: 1 },
      ],
      produces: ['gy_fill'],
    });
  }

  if (hasGraveRange) {
    signals.add('gy_effect');
    signals.add('gy_interaction');
    roles.add('extender');
    timings.add('gy');
  }

  // Self-revive from GY (Plaguespreader): activates in GY and SS this card.
  if (hasGraveRange && summonsSelf) {
    signals.add('revives_from_gy');
    signals.add('ss_from_gy');
    signals.add('special_summons');
    roles.add('extender');
    timings.add('special_summon');
  } else if (summonsFromGrave) {
    // SS another monster from GY (Mezuki, Superbia, Monster Reborn, …) — not "self revive".
    signals.add('ss_from_gy');
    signals.add('special_summons');
    roles.add('extender');
    timings.add('special_summon');
  } else if (hasSpecialSummon) {
    signals.add('special_summons');
  }

  if (hasHandToGraveCost && summonsFromGrave && !summonsSelf) {
    roles.add('starter');
    const actions: EffectAction[] = [
      { op: 'discard', from: 'hand', to: 'gy', filter: 'monster', qty: 1, note: 'cost' },
      {
        op: 'ss',
        from: 'gy',
        to: 'monster',
        filter: extractRaceFilter(lua) ?? 'monster in GY',
        qty: 1,
      },
    ];
    steps.push({
      id: 'mdpro-hand-cost-ss-gy',
      when: 'ignition',
      cost: ['send_monster_hand_to_gy'],
      actions,
      produces: ['gy_body', 'ss_from_gy'],
    });
  } else if (hasGraveRange && summonsSelf) {
    steps.push({
      id: 'mdpro-gy-self-ss',
      when: 'gy',
      cost: extractGyCost(lua),
      actions: [{ op: 'ss', from: 'gy', to: 'monster', filter: 'this card', qty: 1 }],
      produces: ['revives_from_gy', 'gy_effect'],
    });
  } else if (hasGraveRange && summonsFromGrave) {
    steps.push({
      id: 'mdpro-gy-ss',
      when: 'gy',
      cost: extractGyCost(lua),
      actions: [
        {
          op: 'ss',
          from: 'gy',
          to: 'monster',
          filter: extractRaceFilter(lua) ?? 'monster in GY',
          qty: 1,
        },
      ],
      produces: ['ss_from_gy', 'gy_effect'],
    });
  } else if (summonsFromGrave) {
    steps.push({
      id: 'mdpro-ss-gy',
      when: 'activate',
      actions: [
        {
          op: 'ss',
          from: 'gy',
          to: 'monster',
          filter: extractRaceFilter(lua) ?? 'monster in GY',
          qty: 1,
        },
      ],
      produces: ['ss_from_gy'],
    });
  } else if (hasHandToGraveCost) {
    steps.push({
      id: 'mdpro-hand-to-gy',
      when: 'cost',
      actions: [{ op: 'discard', from: 'hand', to: 'gy', qty: 1 }],
      produces: ['hand_to_gy'],
    });
  }

  if (roles.size === 0) {
    roles.add('tech');
  }

  return {
    roles: [...roles],
    timings: [...timings],
    steps,
    signals: [...signals],
  };
}

export function mdproToEffectScript(
  cardId: number,
  name: string,
  lua: string,
  parse: MdproParseResult,
): EffectScript {
  return {
    cardId,
    name,
    roles: parse.roles,
    interrupts: ['none'],
    timings: parse.timings,
    steps: parse.steps,
    luaSource: lua.trim(),
    source: 'manual',
    confidence: parse.steps.length > 0 ? 0.95 : 0.55,
  };
}

function extractGyCost(lua: string): string[] {
  if (/bfgcost|Remove\(/.test(lua)) {
    return ['banish_self_from_gy'];
  }
  if (/SendtoDeck/.test(lua) && /LOCATION_HAND/.test(lua)) {
    return ['send_hand_to_deck'];
  }
  return [];
}

function extractRaceFilter(lua: string): string | null {
  const race = lua.match(/IsRace\(\s*RACE_([A-Z0-9_]+)\s*\)/);
  if (!race?.[1]) {
    return null;
  }
  const canonical: Record<string, string> = {
    PSYCHO: 'Psychic',
    WINDBEAST: 'Winged Beast',
    BEASTWARRIOR: 'Beast-Warrior',
    SEASERPENT: 'Sea Serpent',
    DIVINE: 'Divine-Beast',
  };
  const label =
    canonical[race[1]] ??
    race[1]
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  return `${label} monster`;
}
