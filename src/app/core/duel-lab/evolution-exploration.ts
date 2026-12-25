import type { LabCard, LabDeck } from './deck.models';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import { bag } from './deck-rules';
import { fitLinks, explorationDeployment, explorationInventoryGuard } from './deck-fit-helper';
import { SUMMON_ROUTE_FACTS as FACTS } from './summon-route-facts.generated';
import { SUPPORT_INDEX } from './support-index.generated';
import { hasTrait, isMonster, familyMatches, nameKey, SupportTrait as S } from './support-model';
import {
  resourceRelation,
  conflictsWithSummon,
  namedGoalInventory,
} from './resource-route-planner';
import {
  type LearningRow,
  type LearningSwap,
  type HandLearning,
  selectLearningSwaps,
  applyLearningSwap,
  learningSummary,
} from './duel-learning';

const cards = (ids: readonly number[], catalog: ReadonlyMap<number, LabCard>) =>
  ids.flatMap((id) => (catalog.has(id) ? [catalog.get(id)!] : []));
const countAttr = (main: LabCard[], attr: string, goal: number) =>
  main.filter((c) => c.id !== goal && isMonster(c) && c.attribute?.toUpperCase() === attr).length;
const graveFuel = (main: LabCard[], goal: LabCard) => {
  const g = FACTS[goal.id]?.graveCount;
  if (!g) return 0;
  const found = main.filter(
    (c) =>
      c.id !== goal.id &&
      isMonster(c) &&
      (!g.attribute || c.attribute?.toUpperCase() === g.attribute) &&
      (!g.race || nameKey(c.race ?? '') === g.race) &&
      (!g.family || familyMatches(c, g.family)),
  );
  return g.distinct ? new Set(found.map((c) => c.name.toLowerCase())).size : found.length;
};
function ownRoute(card: LabCard, main: LabCard[]) {
  const f = FACTS[card.id];
  return (
    !!f?.self?.some(
      (r) =>
        r.origin === 'hand' &&
        r.costs.every((g) => countAttr(main, g.attribute, card.id) >= Math.max(4, g.count * 3)) &&
        (r.from === 'hand' ||
          main.some(
            (c) =>
              c.id !== card.id &&
              (FACTS[c.id]?.mill ||
                FACTS[c.id]?.deckSend ||
                hasTrait(SUPPORT_INDEX[c.id], S.randomMill)),
          )),
    ) ||
    (!!f?.graveCount &&
      graveFuel(main, card) >= Math.max(7, f.graveCount.count * 2) &&
      main.some(
        (c) =>
          c.id !== card.id &&
          (FACTS[c.id]?.mill ||
            FACTS[c.id]?.deckSend ||
            hasTrait(SUPPORT_INDEX[c.id], S.randomMill)),
      ))
  );
}
function preservesGoal(goal: LabCard | undefined, before: LabCard[], after: LabCard[]) {
  if (!goal) return true;
  const f = FACTS[goal.id];
  if (after.some((c) => conflictsWithSummon(c, goal) && !before.some((b) => b.id === c.id)))
    return false;
  for (const r of f?.self ?? [])
    for (const g of r.costs) {
      const floor = Math.min(countAttr(before, g.attribute, goal.id), Math.max(4, g.count * 3));
      if (countAttr(after, g.attribute, goal.id) < floor) return false;
    }
  if (
    f?.graveCount &&
    graveFuel(after, goal) < Math.min(graveFuel(before, goal), Math.max(7, f.graveCount.count * 2))
  )
    return false;
  return true;
}
type Axis = NonNullable<LearningSwap['axis']>;
/** Whole-pool exploration. Ranking is a hypothesis; actual paired duels decide promotion. */
export function evolutionResearch(
  rows: readonly LearningRow[],
  deck: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  protectedIds: ReadonlySet<number>,
  fit: readonly { cut: number; add: number }[],
  hand: HandLearning | null,
  goal?: LabCard,
  exclude: (swap: LearningSwap) => boolean = () => false,
) {
  const stats = learningSummary(rows, deck, goal?.id),
    byId = new Map(stats.cards.map((s) => [s.id, s]));
  const main = cards(deck.main, catalog),
    extra = cards(deck.extra, catalog),
    counts = bag([...deck.main, ...deck.extra, ...deck.side]);
  const mainCounts = bag(deck.main),
    protectedAll = new Set([...protectedIds, ...(goal ? [goal.id] : [])]);
  const strict = selectLearningSwaps(rows, deck, catalog, profiles, protectedAll, fit, hand);
  const lowWin = rows.length >= 12 && stats.wins / rows.length < 0.6;
  const explore = rows.length >= 12;
  let searchedMain = 0,
    searchedExtra = 0;
  const ranked: Array<{ card: LabCard; axis: Axis; score: number; route: boolean }> = [];
  const extRank: Array<{ card: LabCard; score: number }> = [];
  const weak = (id: number) => {
    const s = byId.get(id);
    const card = catalog.get(id);
    const corePenalty = card
      ? Math.min(
          3,
          fitLinks(card, main, extra).filter((l) => l.kind !== 'family-support').length * 0.25,
        ) +
        Number(roles(id).includes('starter')) * 1.5
      : 0;
    return s
      ? 3 * (s.friction ?? 0) +
          4 * Math.max(0, (s.openingLoss ?? 0) - (s.absentLoss ?? 0)) +
          0.2 * Math.min(3, mainCounts.get(id) ?? 0) -
          corePenalty
      : 0;
  };
  const roles = (id: number) => profiles.get(id)?.roles ?? [];
  const outcomes = (id: number) => profiles.get(id)?.outcomes ?? [];
  const tactical = [
    'draw_card',
    'negate_effect',
    'destroy_card',
    'banish',
    'bounce_to_hand',
    'bounce_to_deck',
    'special_summon',
  ];
  // Scan every legal card, including the Extra Deck; the bounded shortlist is selected only AFTER scoring.
  for (const card of catalog.values()) {
    card.isExtraDeck ? searchedExtra++ : searchedMain++;
    if ((counts.get(card.id) ?? 0) >= card.max || protectedAll.has(card.id) || card.max < 1)
      continue;
    if (card.isExtraDeck) {
      if (!explorationDeployment(card, main, [...extra, card])) continue;
      const links = fitLinks(card, main, [...extra, card]).filter(
        (l) => l.kind !== 'family-support',
      );
      const value = outcomes(card.id).filter((r) => tactical.includes(r)).length;
      if (!links.length && !value) continue;
      extRank.push({ card, score: 2 * links.length + value });
      continue;
    }
    const route = ownRoute(card, [...main, card]);
    if (goal && conflictsWithSummon(card, goal)) continue;
    if (!explorationDeployment(card, [...main, card], extra, route)) continue;
    const links = fitLinks(card, [...main, card], extra);
    const concrete = links.filter((l) => l.kind !== 'family-support').length;
    const relation = goal ? resourceRelation(goal, card, [...main, card]) : null;
    const f = FACTS[card.id],
      cue = SUPPORT_INDEX[card.id];
    const trigger = profiles.get(card.id)?.triggers ?? [];
    if (
      trigger.includes('on_opponent_activation') &&
      !concrete &&
      !relation &&
      !trigger.some(
        (t) => t === 'on_normal_summon' || t === 'on_main_phase' || t === 'sent_to_grave',
      )
    )
      continue;
    if (
      cue?.families?.length &&
      !cue.families.some((f) => main.some((c) => familyMatches(c, f))) &&
      !concrete
    )
      continue;
    // Unknown effect domain: a naked grave consumer whose only indexed outcome is banish
    // cannot establish a legal payoff target from this evidence.
    if (
      hasTrait(cue, S.deckGraveConsumer) &&
      !cue?.gates?.length &&
      outcomes(card.id).every((x) => x === 'banish')
    )
      continue;
    const mill = !!f?.mill || hasTrait(cue, S.randomMill);
    const setup = !!f?.deckSend || mill || relation === 'summon-setup';
    const useful = outcomes(card.id).filter((r) => tactical.includes(r)).length;
    const body = isMonster(card) && !!card.level && card.level <= 4;
    const playableRole = roles(card.id).some((r) =>
      ['starter', 'extender', 'boardbreaker', 'handtrap', 'floodgate'].includes(r),
    );
    const observed = byId.get(card.id);
    // Generic matching attribute/level and unknown vanilla support are insufficient.
    if (!concrete && !setup && !useful && !playableRole && !(observed && observed.left >= 4))
      continue;
    if (!concrete && !relation && !setup && !playableRole && !observed && useful < 2) continue;
    const axis: Axis =
      relation && (setup || body || concrete)
        ? 'resource'
        : observed
          ? 'ratio'
          : concrete
            ? 'synergy'
            : body
              ? 'body'
              : 'interaction';
    const score =
      Math.min(6, concrete * 1.25) +
      Math.min(3, links.length * 0.3) +
      Number(!!relation) * 2.5 +
      Number(setup) * 8 +
      Number(setup && !!relation && body) * 5 +
      Number(body) * 2 +
      Number(playableRole) * 1.5 +
      Math.min(3, useful) +
      Number(!!observed) *
        (observed
          ? (3 * observed.left) / Math.max(1, observed.seen) - 2 * (observed.friction ?? 0)
          : 0) -
      (body ? 0 : 1);
    ranked.push({ card, axis, score, route });
  }
  ranked.sort((a, b) => b.score - a.score || a.card.id - b.card.id);
  extRank.sort((a, b) => b.score - a.score || a.card.id - b.card.id);
  const cuts = stats.cards
    .filter(
      (s) =>
        s.seen >= 8 &&
        !protectedAll.has(s.id) &&
        !/^Rank-Up-Magic\b/i.test(catalog.get(s.id)?.name ?? '') &&
        (s.retained >= 2 || (s.openingLoss ?? 0) > (s.absentLoss ?? 0) + 0.05),
    )
    .sort((a, b) => weak(b.id) - weak(a.id) || a.id - b.id)
    .slice(0, 12);
  const candidates: Array<{ swap: LearningSwap; score: number }> = strict.map((s) => ({
    swap: s,
    score: weak(s.cut) + 2,
  }));
  const axes: Axis[] = ['resource', 'body', 'synergy', 'interaction', 'ratio'];
  if (explore) {
    for (const axis of axes) {
      for (const entry of ranked.filter((r) => r.axis === axis).slice(0, 12))
        for (const cut of cuts) {
          const swap: LearningSwap = { cut: cut.id, add: entry.card.id, kind: 'explore', axis };
          if (swap.cut === swap.add) continue;
          const next = applyLearningSwap(deck, swap, catalog);
          if (
            !next ||
            !explorationInventoryGuard(
              deck,
              next,
              catalog,
              profiles,
              swap.cut,
              swap.add,
              entry.route,
            ) ||
            !preservesGoal(goal, main, cards(next.main, catalog)) ||
            (goal &&
              namedGoalInventory(goal, deck, catalog) &&
              !namedGoalInventory(goal, next, catalog))
          )
            continue;
          // Rebalance monster density only when the observed deck regularly ends turns empty.
          const balance =
            isMonster(entry.card) &&
            !isMonster(catalog.get(cut.id)!) &&
            main.filter(isMonster).length < 20 &&
            stats.emptyOwnTurns / Math.max(1, stats.ownTurns) > 0.15
              ? 2
              : 0;
          candidates.push({ swap, score: entry.score + weak(cut.id) + balance });
        }
    }
    for (const entry of extRank.slice(0, 8))
      for (const cut of extra.length < 15 ? [null, ...extra] : extra) {
        if (cut && (protectedAll.has(cut.id) || cut.id === entry.card.id)) continue;
        const swap: LearningSwap = {
          cut: cut?.id ?? 0,
          add: entry.card.id,
          kind: 'explore',
          zone: 'extra',
          axis: 'extra',
        };
        const next = applyLearningSwap(deck, swap, catalog);
        if (!next || !explorationInventoryGuard(deck, next, catalog, profiles, swap.cut, swap.add))
          continue;
        // Preserve separately attainable, effect-linked existing Extra Deck routes.
        if (
          cut &&
          fitLinks(cut, main, extra).some((l) => l.kind === 'named' || l.kind === 'detach-trigger')
        )
          continue;
        candidates.push({
          swap,
          score: entry.score - (cut ? fitLinks(cut, main, extra).length * 0.5 : -1),
        });
      }
  }
  const key = (s: LearningSwap) => (s.zone ?? 'main') + ':' + s.cut + ':' + s.add;
  const selected: LearningSwap[] = [],
    seen = new Set<string>(),
    addIds = new Set<number>(),
    cutIds = new Set<number>();
  const ordered = [...candidates].sort(
    (a, b) => b.score - a.score || a.swap.cut - b.swap.cut || a.swap.add - b.swap.add,
  );
  const pick = (a: { swap: LearningSwap; score: number }) => {
    const s = a.swap;
    if (seen.has(key(s)) || addIds.has(s.add) || cutIds.has(s.cut) || exclude(s)) return false;
    seen.add(key(s));
    addIds.add(s.add);
    cutIds.add(s.cut);
    selected.push(s);
    return true;
  };
  if (explore) {
    // Diversify experiments: never spend all rounds on the same weak slot or only familiar archetype cards.
    for (const axis of ['resource', 'body', 'synergy', 'interaction', 'ratio', 'extra'] as Axis[]) {
      const group = ordered.filter((a) => a.swap.axis === axis);
      group.some(pick);
    }
  }
  for (const a of ordered) {
    if (selected.length >= 12) break;
    pick(a);
  }
  return {
    swaps: selected,
    searchedMain,
    searchedExtra,
    lowWin,
    candidateCount: new Set(candidates.map((a) => key(a.swap))).size,
  };
}
