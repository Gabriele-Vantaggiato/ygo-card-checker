import type { LabCard, LabDeck, ReferenceDeck } from './deck.models';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import type { AnchorPlan, AnchorCandidate } from './anchor-planner';
import { cloneDeck, bag, deckErrors, editDeck, deckCopyName } from './deck-rules';
import { SUMMON_ROUTE_FACTS as FACTS } from './summon-route-facts.generated';
import type { SelfResourceRoute, RelativeTributeRoute, SummonRouteFacts } from './route-evidence';
import { SUPPORT_INDEX } from './support-index.generated';
import { ANCHOR_FACTS } from './anchor-facts.generated';
import {
  familyMatches,
  isMonster,
  matchesResource,
  hasTrait,
  SupportTrait as S,
  nameKey,
  selectiveFilter,
} from './support-model';
const cue = (id: number) => SUPPORT_INDEX[id];
const facts = (id: number) => FACTS[id];
const list = (d: LabDeck, c: ReadonlyMap<number, LabCard>) =>
  d.main.flatMap((id) => (c.has(id) ? [c.get(id)!] : []));
const unique = (a: LabCard[]) => [...new Map(a.map((c) => [c.id, c])).values()];
const starter = (c: LabCard, p: ReadonlyMap<number, SemanticCardProfile>) =>
  p.get(c.id)?.roles.includes('starter') ?? false;
const independent = (c: LabCard) =>
  isMonster(c) &&
  !c.isExtraDeck &&
  !!c.level &&
  c.level <= 4 &&
  !/Ritual|Spirit/i.test(c.type) &&
  !hasTrait(cue(c.id), S.cannotNormal);
const attr = (c: LabCard, a: string) =>
  isMonster(c) && !c.isExtraDeck && c.attribute?.toUpperCase() === a;
const resourceFilter = (a: LabCard, g: NonNullable<SummonRouteFacts['graveCount']>) =>
  isMonster(a) &&
  !a.isExtraDeck &&
  (!g.attribute || attr(a, g.attribute)) &&
  (!g.race || nameKey(a.race ?? '') === g.race) &&
  (!g.family || familyMatches(a, g.family));
const sendTarget = (c: LabCard, target: LabCard) =>
  facts(c.id)?.deckSend === true &&
  (cue(c.id)?.sends?.some(
    (f) => !f.uncertain && f.zone === 'deck' && matchesResource(target, f, c.id),
  ) ??
    false);
const feed = (c: LabCard, targets: LabCard[]) =>
  !!facts(c.id)?.mill ||
  hasTrait(cue(c.id), S.randomMill) ||
  targets.some((t) => sendTarget(c, t) || facts(c.id)?.handSendRace === nameKey(t.race ?? ''));
/** Static restrictions apply to the printed attribute before field effects change it. */
/** Named requirements differ from a generic shared attribute. Field-only aliases
 * may pay an on-field cost but never count as a permanent deck name. */
export function namedGoalInventory(
  goal: LabCard,
  deck: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
) {
  const f = facts(goal.id);
  if (!f?.namedTribute && !f?.namedFieldCost) return true;
  const own = [...deck.main, ...deck.extra]
    .flatMap((id) => (catalog.has(id) ? [catalog.get(id)!] : []))
    .filter((c) => c.id !== goal.id);
  if (
    f.namedTribute &&
    own.filter((c) => deckCopyName(c) === f.namedTribute!.name.toLowerCase()).length <
      f.namedTribute.count
  )
    return false;
  if (
    f.namedFieldCost &&
    !own.some(
      (c) =>
        deckCopyName(c) === f.namedFieldCost!.toLowerCase() ||
        facts(c.id)?.fieldAlias?.toLowerCase() === f.namedFieldCost!.toLowerCase(),
    )
  )
    return false;
  return true;
}
export function conflictsWithSummon(card: LabCard, goal: LabCard) {
  const f = facts(card.id),
    a = goal.attribute?.toUpperCase() ?? '';
  return (
    card.id !== goal.id &&
    (f?.noSpecial === true ||
      (!!f?.allowSpecial && !f.allowSpecial.includes(a)) ||
      !!f?.forbidSpecial?.includes(a))
  );
}
function payoffTargets(goal: LabCard, own: LabCard[]) {
  const gates = (cue(goal.id)?.gates ?? []).filter(
    (g) =>
      !g.uncertain &&
      selectiveFilter(g) &&
      ['revive', 'summon', 'search'].includes(g.kind ?? '') &&
      g.zone !== 'extra',
  );
  return gates.flatMap((g) =>
    own.filter(
      (c) =>
        matchesResource(c, g, goal.id) &&
        !(['revive', 'summon'].includes(g.kind ?? '') && facts(c.id)?.exclusiveSummon),
    ),
  );
}
const uniqueNames = (cards: LabCard[]) => new Set(cards.map((c) => c.name.toLowerCase())).size;
function providers(goal: LabCard, catalog: ReadonlyMap<number, LabCard>) {
  // A printed "must first be" or "only" procedure is not a free target.
  if (
    goal.isExtraDeck ||
    !goal.level ||
    goal.level < 5 ||
    !['beast', 'winged beast', 'insect'].includes(nameKey(goal.race ?? '')) ||
    ANCHOR_FACTS[goal.id]?.[13] ||
    hasTrait(cue(goal.id), S.cannotNormal) ||
    /Ritual|Spirit/i.test(goal.type)
  )
    return [];
  return Object.entries(FACTS).flatMap(([id, f]) => {
    const card = catalog.get(+id);
    return card && f.tribute?.races.includes(nameKey(goal.race ?? ''))
      ? [{ card, route: f.tribute }]
      : [];
  });
}
function tributeBody(c: LabCard, goal: LabCard, r: RelativeTributeRoute) {
  return (
    independent(c) && familyMatches(c, r.family) && (c.level ?? 0) + r.bonus >= (goal.level ?? 99)
  );
}
const searchProvider = (c: LabCard, provider: LabCard) =>
  facts(c.id)?.normalSearch?.some((f) => familyMatches(provider, f)) ?? false;
export function resourceRelation(goal: LabCard, partner: LabCard, main: LabCard[]): string | null {
  const f = facts(goal.id),
    p = facts(partner.id);
  if (!f || partner.id === goal.id || conflictsWithSummon(partner, goal)) return null;
  const own = main.filter((c) => c.id !== goal.id);
  if (f.namedTribute && deckCopyName(partner) === f.namedTribute.name.toLowerCase())
    return 'alternate-summon';
  if (
    f.namedFieldCost &&
    (deckCopyName(partner) === f.namedFieldCost!.toLowerCase() ||
      p?.fieldAlias?.toLowerCase() === f.namedFieldCost!.toLowerCase())
  )
    return 'effect-cost-resource';
  if (f.deniesSet && p?.requiresSpellSet) return 'effect-lock';
  if (f.deniesSet && p?.protectsSpellTrap && own.some((c) => facts(c.id)?.requiresSpellSet))
    return 'lock-protection';
  if (
    p?.tribute &&
    p.tribute.races.includes(nameKey(goal.race ?? '')) &&
    !ANCHOR_FACTS[goal.id]?.[13] &&
    own.some((c) => tributeBody(c, goal, p.tribute!))
  )
    return 'alternate-summon';
  for (const r of f.self ?? []) {
    if (!r.costs.every((g) => own.filter((c) => attr(c, g.attribute)).length >= g.count)) continue;
    if (r.origin === 'grave' && !own.some((c) => sendTarget(c, goal) || facts(c.id)?.mill))
      continue;
    if (r.costs.some((g) => attr(partner, g.attribute))) return 'summon-resource';
    if (
      sendTarget(partner, goal) ||
      (r.from === 'grave' &&
        feed(
          partner,
          own.filter((c) => r.costs.some((g) => attr(c, g.attribute))),
        ))
    )
      return 'summon-setup';
  }
  if (
    f.graveCount &&
    own.filter((c) => resourceFilter(c, f.graveCount!)).length >= f.graveCount.count
  ) {
    if (resourceFilter(partner, f.graveCount)) return 'summon-resource';
    if (
      feed(
        partner,
        own.filter((c) => resourceFilter(c, f.graveCount!)),
      )
    )
      return 'summon-setup';
  }
  return null;
}
function complementaryLock(goal: LabCard, catalog: ReadonlyMap<number, LabCard>) {
  if (!facts(goal.id)?.deniesSet) return [];
  return [...catalog.values()]
    .filter((c) => facts(c.id)?.requiresSpellSet && /Trap Card/i.test(c.type))
    .sort((a, b) => a.id - b.id);
}
type RouteScore = {
  score: number;
  self: SelfResourceRoute[];
  graveCount: boolean;
  provider: LabCard[];
  support: LabCard[];
  resources: LabCard[];
  feeders: LabCard[];
  locks: LabCard[];
  payoff: LabCard[];
};
function evaluate(
  goal: LabCard,
  main: LabCard[],
  providerRoutes: ReturnType<typeof providers>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): RouteScore {
  const f = facts(goal.id),
    own = main.filter((c) => c.id !== goal.id);
  const supported: SelfResourceRoute[] = [],
    routeSupport: LabCard[] = [],
    resources: LabCard[] = [],
    feeders: LabCard[] = [],
    matches: LabCard[] = [];
  let score = 0,
    graveCount = false;
  for (const route of f?.self ?? []) {
    const groups = route.costs.map((r) => ({ r, cards: own.filter((c) => attr(c, r.attribute)) }));
    // Costs consume actual copies. Each required attribute is a separate constraint.
    const feasible = groups.every(
      (g) =>
        g.cards.length >= Math.max(4, g.r.count * 3) &&
        g.cards.filter(independent).length >= Math.max(1, g.r.count),
    );
    if (!feasible) continue;
    const targets = groups.flatMap((g) => g.cards),
      producers = own.filter((c) => feed(c, targets)),
      goalSetup = own.filter((c) => sendTarget(c, goal) || facts(c.id)?.mill);
    // Hand-cost revival is not concrete unless there is a way to send the goal to GY.
    if (route.origin === 'grave' && !goalSetup.length) continue;
    if (route.from === 'grave' && !producers.length && targets.filter(independent).length < 8)
      continue;
    supported.push(route);
    resources.push(...targets);
    feeders.push(...producers, ...goalSetup);
    routeSupport.push(...producers, ...goalSetup);
    score +=
      18 +
      groups.reduce(
        (n, g) => n + Math.min(8, g.cards.length) + Math.min(4, g.cards.filter(independent).length),
        0,
      ) +
      Math.min(8, producers.length * 2) +
      (route.origin === 'grave' ? Math.min(5, goalSetup.length) : 0);
    if (route.action === 'banish')
      score += Math.min(6, targets.filter((c) => facts(c.id)?.banishReturn).length * 2);
  }
  if (f?.graveCount) {
    const g = f.graveCount,
      targets = own.filter((c) => resourceFilter(c, g)),
      producers = own.filter((c) => feed(c, targets));
    if (
      targets.length >= Math.max(7, g.count * 2) &&
      (!g.distinct || uniqueNames(targets) >= g.count + 1) &&
      (producers.length >= 1 || targets.filter(independent).length >= 10)
    ) {
      graveCount = true;
      resources.push(...targets);
      feeders.push(...producers);
      routeSupport.push(...producers);
      score += 24 + Math.min(14, targets.length) + Math.min(8, producers.length * 2);
      if (g.exact)
        score +=
          Math.min(
            8,
            producers.filter((c) => !facts(c.id)?.mill && !hasTrait(cue(c.id), S.randomMill))
              .length * 2,
          ) -
          Math.min(
            8,
            producers.filter((c) => facts(c.id)?.mill || hasTrait(cue(c.id), S.randomMill)).length,
          );
    }
  }
  for (const { card, route } of providerRoutes) {
    const bodies = own.filter((c) => tributeBody(c, goal, route)),
      copies = own.filter((c) => c.id === card.id),
      searches = bodies.filter((c) => searchProvider(c, card));
    if (!copies.length || bodies.length < 3 || (!searches.length && copies.length < 2)) continue;
    matches.push(card);
    routeSupport.push(card, ...bodies, ...searches);
    resources.push(...bodies);
    score +=
      35 +
      Math.min(9, copies.length * 3) +
      Math.min(12, searches.length * 3) +
      Math.min(6, bodies.length);
  }
  const payoff = unique(payoffTargets(goal, own));
  if (payoff.length) score += Math.min(16, payoff.length * 4);
  score -= own.filter((c) => conflictsWithSummon(c, goal)).length * 15;
  const locks = own.filter((c) => f?.deniesSet && facts(c.id)?.requiresSpellSet);
  if (supported.length || graveCount || matches.length) score += Math.min(10, locks.length * 5);
  // A donor must still possess an independent game plan. No bonus from excess copies of a boss.
  score +=
    Math.min(10, own.filter((c) => independent(c) && starter(c, profiles)).length) +
    Math.min(8, unique(own.filter(independent)).length);
  return {
    score,
    self: supported,
    graveCount,
    provider: unique(matches),
    support: unique(routeSupport),
    resources: unique(resources),
    feeders: unique(feeders),
    locks: unique(locks),
    payoff,
  };
}
function build(
  goal: LabCard,
  base: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  p: ReturnType<typeof providers>,
  lock?: LabCard,
  setup?: LabCard,
  payoffCard?: LabCard,
): LabDeck | null {
  let deck = cloneDeck(base);
  const initial = evaluate(goal, list(deck, catalog), p, profiles);
  // Preserve genuine setup, low-level fuel and the donor's main starters; cut redundant off-route cards only.
  const protectedIds = new Set([
    ...initial.support.map((c) => c.id),
    ...initial.payoff.map((c) => c.id),
    goal.id,
  ]);
  const keep = new Set(initial.resources.map((c) => c.id));
  const insert = (card: LabCard, count: number) => {
    for (let n = deck.main.filter((id) => id === card.id).length; n < count; n++) {
      const side = deck.side.indexOf(card.id);
      if (side >= 0) deck.side.splice(side, 1);
      const counts = bag(deck.main);
      const cuts = unique(list(deck, catalog))
        .filter(
          (c) =>
            c.id !== card.id &&
            (conflictsWithSummon(c, goal) ||
              (!protectedIds.has(c.id) && (!starter(c, profiles) || counts.get(c.id)! > 1))),
        )
        .sort((a, b) => {
          const rank = (c: LabCard) =>
            Number(conflictsWithSummon(c, goal)) * -200 +
            Number(keep.has(c.id)) * 80 +
            Number(starter(c, profiles)) * 40 +
            Number((counts.get(c.id) ?? 0) === 1) * 22 +
            Number(independent(c)) * 10 -
            5 * (counts.get(c.id) ?? 1);
          return rank(a) - rank(b) || a.id - b.id;
        });
      let next: LabDeck | null = null;
      for (const cut of cuts) {
        const x = editDeck(deck, 'main', card.id, cut.id, catalog);
        if (!x || deckErrors(x, catalog).length) continue;
        // Re-evaluate the *whole* route after every edit so we never cut the last viable gate.
        const v = evaluate(goal, list(x, catalog), p, profiles);
        if (
          v.self.length < initial.self.length ||
          Number(v.graveCount) < Number(initial.graveCount) ||
          v.provider.length < initial.provider.length
        )
          continue;
        next = x;
        break;
      }
      if (!next && deck.main.length < 44) next = editDeck(deck, 'main', card.id, null, catalog);
      if (!next || deckErrors(next, catalog).length) return false;
      deck = next;
    }
    return true;
  };
  if (!insert(goal, Math.min(2, goal.max))) return null;
  if (setup && !insert(setup, 1)) return null;
  if (payoffCard && !insert(payoffCard, 1)) return null;
  if (lock && !insert(lock, Math.min(2, lock.max))) return null;
  if (list(deck, catalog).some((c) => conflictsWithSummon(c, goal))) return null;
  return deck;
}
export function resourceRoutePlans(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  refs: readonly ReferenceDeck[],
): AnchorPlan[] {
  const f = facts(goal.id);
  // This phase covers exact attribute costs, grave conditions and relative
  // tribute providers. Other summon mechanisms continue to use existing verified planners.
  if (goal.isExtraDeck || !isMonster(goal)) return [];
  const ps = providers(goal, catalog);
  if (!f?.self?.length && !f?.graveCount && !f?.deniesSet && !ps.length) return [];
  const lock = complementaryLock(goal, catalog)[0];
  const setupPool = f?.self?.some((r) => r.origin === 'grave')
    ? [...catalog.values()]
        .filter(
          (c) =>
            c.id !== goal.id &&
            !c.isExtraDeck &&
            sendTarget(c, goal) &&
            !(cue(c.id)?.gates ?? []).some((g) => g.kind === 'cost' || g.uncertain),
        )
        .sort(
          (a, b) =>
            Number(isMonster(a)) - Number(isMonster(b)) ||
            Number(!independent(a)) - Number(!independent(b)) ||
            a.id - b.id,
        )
        .slice(0, 8)
    : [];
  const payoffPool = (cue(goal.id)?.gates ?? []).some(
    (g) => !g.uncertain && selectiveFilter(g) && ['revive', 'summon'].includes(g.kind ?? ''),
  )
    ? [...catalog.values()]
        .filter((c) => c.id !== goal.id && !c.isExtraDeck && payoffTargets(goal, [c]).length)
        .sort(
          (a, b) =>
            Number(!!facts(b.id)?.self?.length) - Number(!!facts(a.id)?.self?.length) ||
            Number(hasTrait(cue(b.id), S.selfSpecial)) -
              Number(hasTrait(cue(a.id), S.selfSpecial)) ||
            a.id - b.id,
        )
        .slice(0, 20)
    : [];
  const scored = refs
    .flatMap((ref) => {
      if (deckErrors(ref, catalog).length) return [];
      const metrics = evaluate(goal, list(ref, catalog), ps, profiles);
      if (!metrics.self.length && !metrics.graveCount && !metrics.provider.length) return [];
      return [{ ref, metrics }];
    })
    .sort(
      (a, b) =>
        b.metrics.score - a.metrics.score ||
        Math.abs(a.ref.main.length - 40) - Math.abs(b.ref.main.length - 40) ||
        a.ref.id.localeCompare(b.ref.id),
    );
  // Consider multiple source engines, not the first eligible historical list.
  const distinct = new Set<string>(),
    out: Array<{ plan: AnchorPlan; score: number; family: string }> = [];
  for (const { ref, metrics } of scored) {
    const family = ref.archetype || ref.name.split(' — ')[0];
    if (distinct.has(family)) continue;
    distinct.add(family);
    if (distinct.size > 8) break;
    for (const complement of lock ? [lock, undefined] : [undefined]) {
      // Anti-set payoff applies to a concrete lock; do not graft it onto a tribute-only deck.
      if (complement && !metrics.provider.length) continue;
      const setup = setupPool.find(
        (c) => !ref.main.includes(c.id) && !metrics.self.some((r) => r.origin === 'grave'),
      );
      const payoffCard = metrics.payoff.length
        ? undefined
        : payoffPool.find((c) => !ref.main.includes(c.id) && !conflictsWithSummon(c, goal));
      const d = build(goal, ref, catalog, profiles, ps, complement, setup, payoffCard);
      if (!d) continue;
      const v = evaluate(goal, list(d, catalog), ps, profiles);
      if (!v.self.length && !v.graveCount && !v.provider.length) continue;
      const candidates: AnchorCandidate[] = [];
      const put = (cards: LabCard[], it: string, en: string) => {
        for (const c of cards)
          if (!candidates.some((x) => x.id === c.id))
            candidates.push({ id: c.id, reasons: [it], englishReasons: [en] });
      };
      put(
        v.provider,
        'Evocazione dal Deck/mano compatibile con tipo e Livello relativo',
        'Deck/hand summon matching type and relative level',
      );
      put(
        v.locks,
        'Completa il blocco: magie da settare prima di attivarle',
        'Completes the lock: spells must be set first',
      );
      put(
        v.feeders,
        'Prepara accesso o risorse del cimitero',
        'Sets up access or graveyard resources',
      );
      put(
        v.resources,
        'Materiale o risorsa richiesta da una via di evocazione',
        'Material or resource required by a summon route',
      );
      const notes = [
        `Nucleo reale HAT: ${ref.name}. Scelto sulle condizioni di Evocazione, non sul solo Livello.`,
      ];
      const en = [`Real HAT core: ${ref.name}. Selected for summon conditions, not Level alone.`];
      for (const r of v.self) {
        const text = r.costs.map((x) => x.count + ' ' + x.attribute).join(' + ');
        notes.push(
          `Via autonoma da ${r.origin === 'grave' ? 'GY' : 'mano'}: ${r.action === 'banish' ? 'bandisci' : 'invia al GY'} ${text} da ${r.from === 'grave' ? 'GY' : 'mano'} (risorse distinte).`,
        );
        en.push(
          `Self-summon from ${r.origin}: ${r.action} ${text} from ${r.from} (distinct resources).`,
        );
      }
      if (v.graveCount && f?.graveCount) {
        const g = f.graveCount,
          desc =
            (g.exact ? 'exactly ' : 'at least ') +
            g.count +
            ' ' +
            (g.attribute ?? g.race ?? g.family ?? 'monsters') +
            (g.distinct ? ' distinct names' : '');
        notes.push(
          'Condizione GY: ' +
            (g.exact ? 'esattamente ' : 'almeno ') +
            g.count +
            ' ' +
            (g.attribute ?? g.race ?? g.family ?? 'mostri') +
            (g.distinct ? ' con nomi diversi' : '') +
            '. Non è un costo di banish.',
        );
        en.push('GY condition: ' + desc + '. This does not consume cards.');
      }
      for (const card of v.provider) {
        const route = facts(card.id)!.tribute!;
        const bodies = list(d, catalog).filter((c) => tributeBody(c, goal, route));
        const starters = unique(bodies.filter((c) => searchProvider(c, card))).map((c) => c.name);
        notes.push(
          `${starters.join(', ') || route.family} → ${card.name} → ${goal.name}: serve il tributo compatibile sul campo; se la Trappola lascia il campo si perde il mostro.`,
        );
        en.push(
          `${starters.join(', ') || route.family} → ${card.name} → ${goal.name}: needs matching tribute on field; losing the Trap destroys the monster.`,
        );
      }
      if (v.locks.length) {
        notes.push(
          'Effetti complementari: vietare il Set e obbligare a settare le magie crea il lock; carte già settate ed effetti mostro restano possibili.',
        );
        en.push(
          'Complementary effects: deny setting while spells require setting; previously set cards and monster effects still work.',
        );
      }
      if (v.payoff.length) {
        notes.push(
          'Risorse per il payoff: ' +
            v.payoff
              .slice(0, 4)
              .map((c) => c.name)
              .join(', ') +
            '.',
        );
        en.push(
          'Effect payoff resources: ' +
            v.payoff
              .slice(0, 4)
              .map((c) => c.name)
              .join(', ') +
            '.',
        );
      }
      notes.push(
        'Accesso strutturale e piano B preservato; non è una combo garantita né una stima del win rate.',
      );
      en.push(
        'Structural access and preserved fallback plan; not a guaranteed combo or win-rate estimate.',
      );
      const markers = unique([
        ...v.support,
        ...list(d, catalog).filter((c) => starter(c, profiles) && independent(c)),
      ])
        .filter((c) => d.main.includes(c.id) && c.id !== goal.id)
        .map((c) => c.id)
        .slice(0, 12);
      out.push({
        family,
        score: v.score,
        plan: {
          kind: 'evidence',
          deck: d,
          markers,
          notes,
          englishNotes: en,
          candidates: candidates.slice(0, 20),
          referenceName: ref.name,
          accessClaim: 'not-modeled',
        },
      });
    }
  }
  out.sort(
    (a, b) =>
      b.score - a.score || (a.plan.referenceName ?? '').localeCompare(b.plan.referenceName ?? ''),
  );
  const picked: AnchorPlan[] = [],
    families = new Set<string>();
  for (const item of out) {
    if (families.has(item.family)) continue;
    families.add(item.family);
    picked.push(item.plan);
    if (picked.length >= 3) break;
  }
  return picked;
}
