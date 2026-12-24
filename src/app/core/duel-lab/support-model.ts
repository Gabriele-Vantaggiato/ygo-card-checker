import type { LabCard } from './deck.models';

/** Conservative, offline observations. No card effects are executed here. */
export const SupportTrait = {
  discardConsumer: 1,
  discardEffect: 2,
  discardCost: 4,
  graveConsumer: 8,
  deckToGrave: 16,
  randomMill: 32,
  emptyHand: 64,
  cannotNormal: 128,
  selfSpecial: 256,
  summonRestriction: 512,
  deckGraveConsumer: 1024,
  reliableDiscard: 2048,
  constrainedDiscard: 4096,
} as const;
export type ResourceZone = 'deck' | 'extra' | 'hand' | 'grave' | 'field' | 'banished';
export interface ResourceFilter {
  zone: ResourceZone;
  kind?: 'search' | 'summon' | 'cost' | 'revive' | 'send' | 'condition';
  min?: number;
  named?: readonly number[];
  families?: readonly string[];
  excludedNamed?: readonly number[];
  excludedFamilies?: readonly string[];
  races?: readonly string[];
  attributes?: readonly string[];
  levelMin?: number;
  levelMax?: number;
  categories?: readonly ('monster' | 'spell' | 'trap')[];
  monsterKinds?: readonly string[];
  excludeSelf?: boolean;
  /** A known additional predicate is not supported by this index. */
  uncertain?: boolean;
}
export interface SupportCue {
  /** Positive references only (no self-name, except clauses, or opponent-only references). */
  named?: readonly number[];
  families?: readonly string[];
  gates?: readonly ResourceFilter[];
  sends?: readonly ResourceFilter[];
  discards?: readonly ResourceFilter[];
  traits?: number;
}
export const nameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const spellTrap = /(?:spell|trap) card/i;
export function isMonster(card: LabCard): boolean {
  return !spellTrap.test(card.type);
}

export function hasTrait(cue: SupportCue | undefined, trait: number): boolean {
  return !!((cue?.traits ?? 0) & trait);
}

/** Name metadata may be misleading e.g. Infernity Archfiend has both names,
 * and many unrelated cards have generic labels. This function is restricted
 * to family names positively observed in actual effect text. */
export function familyMatches(card: LabCard, family: string): boolean {
  // YGOPRODeck also groups cards by lore: a bare label without a setcode
  // is not evidence that e.g. Dark Blade belongs to the Dark World archetype.
  if ((card.setcodes?.length ?? 0) > 0 && nameKey(card.archetype ?? '') === family) return true;
  const name = ' ' + nameKey(card.name) + ' ';
  return name.includes(' ' + family + ' ');
}

export function matchesResource(card: LabCard, filter: ResourceFilter, ownerId?: number): boolean {
  if (filter.excludeSelf && card.id === ownerId) return false;
  if (
    filter.excludedNamed?.includes(card.id) ||
    filter.excludedFamilies?.some((f) => familyMatches(card, f))
  )
    return false;
  if (filter.named?.length && !filter.named.includes(card.id)) return false;
  if (filter.families?.length && !filter.families.some((f) => familyMatches(card, f))) return false;
  if (filter.races?.length && !filter.races.includes(nameKey(card.race ?? ''))) return false;
  if (filter.attributes?.length && !filter.attributes.includes(nameKey(card.attribute ?? '')))
    return false;
  if ((filter.levelMin != null || filter.levelMax != null) && /xyz/i.test(card.type)) return false;
  if (filter.levelMin != null && (card.level == null || card.level < filter.levelMin)) return false;
  if (filter.levelMax != null && (card.level == null || card.level > filter.levelMax)) return false;
  if (filter.monsterKinds?.length) {
    const type = nameKey(card.type);
    if (
      !filter.monsterKinds.every((kind) =>
        kind === 'normal'
          ? /^normal\b/.test(type)
          : new RegExp('(?:^| )' + kind + '(?: |$)').test(type),
      )
    )
      return false;
  }
  if (filter.categories?.length) {
    const category = /spell card/i.test(card.type)
      ? 'spell'
      : /trap card/i.test(card.type)
        ? 'trap'
        : 'monster';
    if (!filter.categories.includes(category)) return false;
  }
  return true;
}
export function selectiveFilter(filter: ResourceFilter) {
  return !!(
    filter.named?.length ||
    filter.families?.length ||
    filter.races?.length ||
    filter.attributes?.length ||
    filter.monsterKinds?.length ||
    filter.levelMin != null ||
    filter.levelMax != null
  );
}
export function targetCount(filter: ResourceFilter, cards: readonly LabCard[], ownerId: number) {
  return cards.filter((c) => matchesResource(c, filter, ownerId)).length;
}
