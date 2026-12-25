import type { SemanticCardProfile } from '../../models/semantic-card.model';
import type { Candidate, LabCard, LabDeck } from './deck.models';
import { bag, deckErrors, editDeck } from './deck-rules';
import { SUPPORT_INDEX } from './support-index.generated';
import {
  type ResourceFilter,
  SupportTrait as S,
  familyMatches,
  hasTrait,
  isMonster,
  matchesResource,
  selectiveFilter,
} from './support-model';
import { atLeastOne, pairedSwapOpening } from './opening-sampler';
import { modeledGoalAccess } from './rank-up';
import { nativeRecipe, matchFusion, matchSynchro } from './native-recipes';
import { summonRequirement } from './summon-requirements';
import { Cycle, cycle } from './cycle-profile';
import { CYCLE_FACTS } from './cycle-facts.generated';
import { HIGH_HAND_FRICTION } from './deck-fit-friction.generated';

export type FitLinkKind =
  | 'named'
  | 'family-support'
  | 'resource'
  | 'discard-effect'
  | 'grave-setup'
  | 'banish-cycle'
  | 'detach-trigger';
export interface FitLink {
  partnerId: number;
  sourceId: number;
  kind: FitLinkKind;
}
export interface FitSwap {
  cut: number;
  add: number;
  links: FitLink[];
  previousPartners: number;
  newPartners: number;
  goalAccess: { baseline: number; proposed: number; trials: number } | null;
}
export interface FitReport {
  monsters: number;
  spells: number;
  traps: number;
  starters: number;
  extenders: number;
  interaction: number;
  dependencies: number[];
  linkedNames: number;
  mainNames: number;
  noMarker: number | null;
  nextMarker: number | null;
  swaps: FitSwap[];
  handSize: number;
  seed: number;
}
const cue = (c: LabCard) => SUPPORT_INDEX[c.id];
const cards = (ids: readonly number[], catalog: ReadonlyMap<number, LabCard>) =>
  ids.flatMap((id) => {
    const card = catalog.get(id);
    return card ? [card] : [];
  });
const distinct = (list: LabCard[]) => [...new Map(list.map((c) => [c.id, c])).values()];
const broad = new Set([
  'chaos',
  'number',
  'number c',
  'cxyz',
  'greed',
  'forbidden',
  'd d',
  'dragon',
  'warrior',
]);

function positiveTarget(g: ResourceFilter): boolean {
  return (
    !g.uncertain && selectiveFilter(g) && ['search', 'summon', 'revive'].includes(g.kind ?? '')
  );
}

function targetPresent(
  owner: LabCard,
  g: ResourceFilter,
  main: LabCard[],
  extra: LabCard[],
): boolean {
  const inventory =
    g.zone === 'extra'
      ? extra
      : ['grave', 'banished', 'field'].includes(g.zone)
        ? [...main, ...extra]
        : main;
  // One physical source copy is occupied by the effect. Do not count it as
  // a resource for its own activation (other copies remain available when allowed).
  const available = [...inventory];
  const self = available.findIndex((c) => c.id === owner.id);
  if (self >= 0) available.splice(self, 1);
  return available.filter((c) => matchesResource(c, g, owner.id)).length >= (g.min ?? 1);
}

/** A conservative dependency warning, not a proof a card is dead. Alternative gates are not AND-ed. */
function missingTarget(owner: LabCard, main: LabCard[], extra: LabCard[]): boolean {
  const gates = (cue(owner)?.gates ?? []).filter(positiveTarget);
  return !!gates.length && gates.every((g) => !targetPresent(owner, g, main, extra));
}

/** Level alone can be very broad (e.g. Vampire Dragon); do not count that as a concrete partner. */
function specificTarget(g: ResourceFilter): boolean {
  return (
    positiveTarget(g) &&
    !!(
      g.named?.length ||
      g.families?.length ||
      g.races?.length ||
      g.attributes?.length ||
      g.monsterKinds?.length
    )
  );
}

function printedXyzMaterial(goal: LabCard, c: LabCard): boolean {
  const req = summonRequirement(goal);
  return (
    !!req?.exact &&
    !c.isExtraDeck &&
    isMonster(c) &&
    c.level === req.level &&
    (!req.race || req.race === c.race) &&
    (!req.attribute || req.attribute === c.attribute)
  );
}

function reason(a: LabCard, b: LabCard, main: LabCard[], extra: LabCard[]): FitLinkKind | null {
  const ca = cue(a),
    cb = cue(b);
  if (a.id === b.id) return null;
  if (
    cycle(a.id, Cycle.banishedRecover) &&
    cycle(b.id, Cycle.selfBanish) &&
    !b.isExtraDeck &&
    isMonster(b) &&
    (!CYCLE_FACTS[a.id]?.[1] || (!!b.level && b.level <= CYCLE_FACTS[a.id][1]))
  )
    return 'banish-cycle';
  if (cycle(a.id, Cycle.detach) && cycle(b.id, Cycle.anyGy) && printedXyzMaterial(a, b))
    return 'detach-trigger';
  if (!ca) return null;
  if (ca.named?.includes(b.id)) return 'named';
  if (
    ca.gates?.some(
      (g) =>
        specificTarget(g) &&
        targetPresent(a, g, main, extra) &&
        (g.zone === 'extra'
          ? !!b.isExtraDeck
          : ['deck', 'hand'].includes(g.zone)
            ? !b.isExtraDeck
            : true) &&
        matchesResource(b, g, a.id),
    )
  )
    return 'resource';
  if (
    hasTrait(ca, S.discardEffect) &&
    hasTrait(cb, S.discardConsumer) &&
    !missingTarget(a, main, extra) &&
    ca.discards?.some((g) => !g.uncertain && matchesResource(b, g, a.id))
  )
    return 'discard-effect';
  if (
    !b.isExtraDeck &&
    hasTrait(ca, S.deckToGrave) &&
    hasTrait(cb, S.deckGraveConsumer) &&
    (!hasTrait(cb, S.discardConsumer) || hasTrait(cb, S.selfSpecial)) &&
    !missingTarget(a, main, extra) &&
    !missingTarget(b, main, extra) &&
    ca.sends?.some((g) => !g.uncertain && matchesResource(b, g, a.id))
  )
    return 'grave-setup';
  if (
    ca.families?.some((f) => !broad.has(f) && familyMatches(b, f)) &&
    !(ca.gates ?? []).some(
      (g) =>
        selectiveFilter(g) && !g.uncertain && g.families?.length && !matchesResource(b, g, a.id),
    )
  )
    return 'family-support';
  return null;
}

/** One edge per real present partner, not count of common words or copies. */
export function fitLinks(card: LabCard, main: LabCard[], extra: LabCard[]): FitLink[] {
  return distinct([...main, ...extra])
    .flatMap((partner) => {
      const outward = reason(card, partner, main, extra);
      const inward = reason(partner, card, main, extra);
      const strength = (kind: FitLinkKind | null) =>
        !kind
          ? 0
          : kind === 'family-support'
            ? 1
            : kind === 'named'
              ? 2
              : kind === 'resource'
                ? 3
                : 4;
      const isOutward = strength(outward) >= strength(inward);
      const kind = isOutward ? outward : inward;
      return kind
        ? [{ partnerId: partner.id, kind, sourceId: isOutward ? card.id : partner.id }]
        : [];
    })
    .sort((a, b) => a.partnerId - b.partnerId);
}

function materialAvailable(goal: LabCard, main: LabCard[]): boolean | null {
  const req = summonRequirement(goal);
  if (req?.exact) {
    return (
      main.filter(
        (c) =>
          isMonster(c) &&
          c.level === req.level &&
          (!req.race || c.race === req.race) &&
          (!req.attribute || c.attribute === req.attribute),
      ).length >= req.count
    );
  }
  const native = nativeRecipe(goal);
  if (native?.kind === 'fusion') return !!matchFusion(native.slots, main);
  if (native?.kind === 'synchro' && goal.level) return !!matchSynchro(native, goal.level, main);
  return null;
}

type Options = {
  markers: ReadonlySet<number>;
  anchor: number | null;
  goal?: LabCard;
  seed: number;
  handSize: number;
};
const interactionRoles = ['handtrap', 'boardbreaker', 'floodgate'];
const strategicRoles = ['starter', 'extender', 'engine_piece', ...interactionRoles];
const protectiveCycles = [
  Cycle.banishedRecover,
  Cycle.anyGy,
  Cycle.selfBanish,
  Cycle.refill,
  Cycle.destroyOwn,
  Cycle.destroyTrigger,
  Cycle.alteredAtkPayoff,
  Cycle.alterEnemyAtk,
  Cycle.nonEffectRevive,
  Cycle.bounceOpponent,
  Cycle.discardTriggerEffect,
  Cycle.discardTriggerAny,
  Cycle.discardEffectProvider,
  Cycle.graveSummonTrigger,
  Cycle.boardLimit,
];
const strategicOutcomes = [
  'draw_card',
  'negate_effect',
  'destroy_card',
  'banish',
  'bounce_to_hand',
  'bounce_to_deck',
  'special_summon',
];
const outcomeHas = (
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  card: number,
  outcome: string,
) => profiles.get(card)?.outcomes.some((r) => r === outcome) ?? false;
const cardCategory = (c: LabCard) =>
  isMonster(c) ? 'monster' : /spell card/i.test(c.type) ? 'spell' : 'trap';
const usefulTraits = [
  S.graveConsumer,
  S.deckToGrave,
  S.discardEffect,
  S.selfSpecial,
  S.deckGraveConsumer,
  S.reliableDiscard,
];
/** Exact fingerprint, because a Warrior search and a LIGHT search are not equivalent. */
function filterKey(filter: ResourceFilter): string {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(filter)
        .filter(([, value]) => value != null)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => [key, Array.isArray(value) ? [...value].sort() : value]),
    ),
  );
}

function preservesOperations(cut: LabCard, add: LabCard, knownMissing: boolean): boolean {
  if (knownMissing) return true;
  if (cardCategory(cut) !== cardCategory(add)) return false;
  const from = cue(cut),
    to = cue(add);
  // A recognized search/extension is not interchangeable with another card simply
  // because both cards share more partners. Require its exact operation and target
  // domain. Broad self-special/GY tags alone cannot justify cutting actual effects.
  if (!from) return /^Normal Monster$/i.test(cut.type);
  if (usefulTraits.some((t) => hasTrait(from, t) && !hasTrait(to, t))) return false;
  const positive = from.gates?.filter(positiveTarget) ?? [];
  if (
    positive.some(
      (g) => !(to?.gates ?? []).some((h) => positiveTarget(h) && filterKey(h) === filterKey(g)),
    )
  )
    return false;
  const matchingDiscards =
    from.discards?.length &&
    hasTrait(from, S.discardEffect) &&
    from.discards.every((f) => to?.discards?.some((g) => filterKey(g) === filterKey(f)));
  const matchingSends =
    from.sends?.length &&
    hasTrait(from, S.deckToGrave) &&
    from.sends.every((f) => to?.sends?.some((g) => filterKey(g) === filterKey(f)));
  return !!positive.length || !!matchingDiscards || !!matchingSends;
}
function plausibleDeployment(card: LabCard, available: LabCard[], extra: LabCard[]) {
  if (HIGH_HAND_FRICTION.has(card.id)) return false;
  if (!isMonster(card)) return true;
  if (
    hasTrait(cue(card), S.cannotNormal) ||
    cycle(card.id, Cycle.restrictedSummon) ||
    /Ritual/i.test(card.type)
  )
    return false;
  // A generic self-Special-Summon observation could refer to the GY, as
  // with Garunix. It is not evidence this boss can be deployed from the hand.
  if ((card.level ?? 0) > 4) return false;
  if (
    /Tuner/i.test(card.type) &&
    !extra.some(
      (e) =>
        /Synchro/i.test(e.type) &&
        materialAvailable(e, [card, ...available.filter((c) => !/Tuner/i.test(c.type))]),
    )
  )
    return false;
  return true;
}

/** Inventory feasibility for exploratory swaps, not an equivalence or guarantee.
 * Unlike the advisory Deck Helper, preserve deck-level gates rather than identical individual effects. */
export function explorationDeployment(
  card: LabCard,
  main: LabCard[],
  extra: LabCard[],
  knownRoute = false,
) {
  if (missingTarget(card, main, extra)) return false;
  const sends = (cue(card)?.sends ?? []).filter((g) => !g.uncertain && selectiveFilter(g));
  if (sends.length && !sends.some((g) => targetPresent(card, g, main, extra))) return false;
  if (
    (cue(card)?.gates ?? []).some(
      (g) =>
        !g.uncertain &&
        selectiveFilter(g) &&
        ['cost', 'condition'].includes(g.kind ?? '') &&
        !targetPresent(card, g, main, extra),
    )
  )
    return false;
  return card.isExtraDeck
    ? materialAvailable(card, main) === true
    : knownRoute || plausibleDeployment(card, main, extra);
}
export function explorationInventoryGuard(
  before: LabDeck,
  after: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  cut: number,
  add: number,
  knownRoute = false,
) {
  if (deckErrors(after, catalog).length) return false;
  const bm = cards(before.main, catalog),
    be = cards(before.extra, catalog),
    am = cards(after.main, catalog),
    ae = cards(after.extra, catalog);
  const added = catalog.get(add);
  if (!added || !explorationDeployment(added, am, ae, knownRoute)) return false;
  if (
    be.some(
      (c) =>
        ae.some((e) => e.id === c.id) &&
        materialAvailable(c, bm) === true &&
        materialAvailable(c, am) !== true,
    )
  )
    return false;
  for (const owner of distinct([...bm, ...be])) {
    if (![...am, ...ae].some((c) => c.id === owner.id)) continue;
    if (
      (cue(owner)?.gates ?? []).some(
        (g) =>
          positiveTarget(g) && targetPresent(owner, g, bm, be) && !targetPresent(owner, g, am, ae),
      )
    )
      return false;
  }
  for (const role of strategicRoles) {
    if (
      bm.some((c) => roleHas(profiles, c.id, role)) &&
      !am.some((c) => roleHas(profiles, c.id, role))
    )
      return false;
  }
  return ![...am, ...ae].some(
    (c) => c.id === cut && missingTarget(c, am, ae) && !missingTarget(c, bm, be),
  );
}
const roleHas = (profiles: ReadonlyMap<number, SemanticCardProfile>, card: number, role: string) =>
  profiles.get(card)?.roles.some((r) => r === role) ?? false;

/**
 * Independent, read-only deck review. The recommender's suggestions are hypotheses.
 * A proposed swap must add a real indexed partner after the removal and preserve
 * explicit markers, role coverage, and already available printed material sets.
 * It never changes the original deck or uses win-rate labels for static evidence.
 */
export function reviewDeckFit(
  deck: LabDeck,
  candidates: readonly Candidate[],
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  options: Options,
): FitReport {
  const main = cards(deck.main, catalog),
    extra = cards(deck.extra, catalog),
    names = distinct(main);
  const links = new Map(names.map((c) => [c.id, fitLinks(c, main, extra)]));
  const dependencies = names
    .filter((c) => missingTarget(c, main, extra))
    .map((c) => c.id)
    .sort((a, b) => a - b);
  const markedCount = deck.main.filter((id) => options.markers.has(id)).length;
  const markerAvailable = !!options.markers.size && deck.main.length > options.handSize;
  const rate = markerAvailable ? atLeastOne(deck.main.length, markedCount, options.handSize) : null;
  const nextMarker =
    rate !== null && rate < 1 ? markedCount / (deck.main.length - options.handSize) : null;
  const report: FitReport = {
    monsters: main.filter(isMonster).length,
    spells: main.filter((c) => /spell card/i.test(c.type)).length,
    traps: main.filter((c) => /trap card/i.test(c.type)).length,
    starters: deck.main.filter((id) => roleHas(profiles, id, 'starter')).length,
    extenders: deck.main.filter((id) => roleHas(profiles, id, 'extender')).length,
    interaction: deck.main.filter((id) => interactionRoles.some((r) => roleHas(profiles, id, r)))
      .length,
    dependencies,
    linkedNames: [...links.values()].filter((x) => x.length).length,
    mainNames: names.length,
    noMarker: rate === null ? null : 1 - rate,
    nextMarker,
    swaps: [],
    seed: options.seed,
    handSize: options.handSize,
  };
  if (deckErrors(deck, catalog).length) return report;
  const originalCount = bag(deck.main);
  const protectedIds = new Set([...options.markers, options.anchor, options.goal?.id]);
  const protectedMaterials = extra.filter((c) => materialAvailable(c, main));
  const all = distinct([...main, ...extra]);
  const baselineMissing = new Set(
    all.filter((c) => missingTarget(c, main, extra)).map((c) => c.id),
  );
  // Unknown cards are not bad cards. Never nominate an unindexed staple as a cut
  // merely because its tactical removal/protection lacks textual links.
  const cuts = names
    .filter(
      (c) =>
        !protectedIds.has(c.id) &&
        !/^Rank-Up-Magic\b/i.test(c.name) &&
        (!!cue(c) || /^Normal Monster$/i.test(c.type)),
    )
    .sort(
      (a, b) =>
        Number(baselineMissing.has(b.id)) - Number(baselineMissing.has(a.id)) ||
        (links.get(a.id)?.length ?? 0) - (links.get(b.id)?.length ?? 0) ||
        a.id - b.id,
    )
    .slice(0, 16);
  const considered = [...new Map(candidates.map((c) => [c.card.id, c])).values()]
    .filter((c) => catalog.has(c.card.id) && !catalog.get(c.card.id)!.isExtraDeck)
    .slice(0, 32);
  const hypotheses: Array<FitSwap & { deck: LabDeck; gain: number; score: number }> = [];
  for (const cut of cuts) {
    const reduced = editDeck(deck, 'main', null, cut.id, catalog)!;
    const reducedMain = cards(reduced.main, catalog);
    const outgoing = fitLinks(cut, reducedMain, extra);
    for (const candidate of considered) {
      const add = catalog.get(candidate.card.id)!;
      if (add.id === cut.id || add.name.toLowerCase() === cut.name.toLowerCase()) continue;
      if (strategicRoles.some((r) => roleHas(profiles, cut.id, r) && !roleHas(profiles, add.id, r)))
        continue;
      if (
        strategicOutcomes.some(
          (r) => outcomeHas(profiles, cut.id, r) && !outcomeHas(profiles, add.id, r),
        )
      )
        continue;
      if (protectiveCycles.some((f) => cycle(cut.id, f) && !cycle(add.id, f))) continue;
      if (!plausibleDeployment(add, reducedMain, extra)) continue;
      if (!preservesOperations(cut, add, baselineMissing.has(cut.id))) continue;
      const proposed = editDeck(deck, 'main', add.id, cut.id, catalog);
      if (!proposed || deckErrors(proposed, catalog).length) continue;
      const proposedMain = cards(proposed.main, catalog);
      const incoming = fitLinks(add, proposedMain, extra);
      const previousPartners = outgoing.length,
        newPartners = incoming.length;
      const gain = newPartners - previousPartners;
      if (missingTarget(add, proposedMain, extra) || gain < 1 || newPartners < 2) continue;
      if (incoming.filter((l) => l.kind !== 'family-support').length < 2) continue;
      if (
        (cue(add)?.gates ?? []).some(
          (g) =>
            !g.uncertain &&
            selectiveFilter(g) &&
            ['cost', 'condition'].includes(g.kind ?? '') &&
            !targetPresent(add, g, proposedMain, extra),
        )
      )
        continue;
      if (protectedMaterials.some((c) => materialAvailable(c, proposedMain) !== true)) continue;
      if (
        all.some(
          (c) =>
            (c.id !== cut.id || (originalCount.get(c.id) ?? 0) > 1) &&
            !baselineMissing.has(c.id) &&
            missingTarget(c, proposedMain, extra),
        )
      )
        continue;
      // Preserve direct search/revival targets even when another option is still present.
      if (
        all.some(
          (owner) =>
            (owner.id !== cut.id || (originalCount.get(cut.id) ?? 0) > 1) &&
            cue(owner)?.gates?.some(
              (g) =>
                positiveTarget(g) &&
                targetPresent(owner, g, main, extra) &&
                !targetPresent(owner, g, proposedMain, extra),
            ),
        )
      )
        continue;
      hypotheses.push({
        cut: cut.id,
        add: add.id,
        links: incoming,
        previousPartners,
        newPartners,
        gain,
        score: candidate.score,
        goalAccess: null,
        deck: proposed,
      });
    }
  }
  hypotheses.sort((a, b) => b.gain - a.gain || b.score - a.score || a.cut - b.cut || a.add - b.add);
  const trials = 192;
  const baseline = options.goal
    ? modeledGoalAccess(deck, options.goal, catalog, options.seed, trials, options.handSize)
    : null;
  const used = new Set<number>();
  for (const h of hypotheses.slice(0, 24)) {
    if (used.has(h.cut) || report.swaps.some((s) => s.add === h.add)) continue;
    if (baseline !== null) {
      const proposed = modeledGoalAccess(
        h.deck,
        options.goal,
        catalog,
        options.seed,
        trials,
        options.handSize,
        (i, n) => pairedSwapOpening(deck.main, options.seed, i, n, h.cut, h.add),
      );
      // Retain known opening access at identical physical random positions.
      if (proposed === null || proposed < baseline) continue;
      h.goalAccess = { baseline, proposed, trials };
    }
    const { cut, add, links, previousPartners, newPartners, goalAccess } = h;
    report.swaps.push({ cut, add, links, previousPartners, newPartners, goalAccess });
    used.add(h.cut);
    if (report.swaps.length === 4) break;
  }
  return report;
}
