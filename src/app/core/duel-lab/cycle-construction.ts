import type { SemanticCardProfile } from '../../models/semantic-card.model';
import type { LabCard, LabDeck, ReferenceDeck } from './deck.models';
import { bag, cloneDeck, deckErrors, editDeck } from './deck-rules';
import { fitLinks } from './deck-fit-helper';
import { Cycle, cycle } from './cycle-profile';
import { rankUpRoutes } from './rank-up';
import { summonRequirement } from './summon-requirements';
import { SUPPORT_INDEX } from './support-index.generated';
import {
  hasTrait,
  isMonster,
  matchesResource,
  familyMatches,
  SupportTrait as S,
} from './support-model';
import { HIGH_HAND_FRICTION } from './deck-fit-friction.generated';
import { planAnchor, type AnchorPlan } from './anchor-planner';
import { resourceRoutePlans, resourceRelation, namedGoalInventory } from './resource-route-planner';
import { sampleOpening } from './opening-sampler';
import { CYCLE_VALIDATION } from './cycle-validation.generated';
import { OPPONENT_GATED_RECYCLERS, OWN_MATERIAL_REFILL } from './cycle-gates.generated';

export type CycleConnection = { card: number; partner: number; kind: string; weight: number };
export type CycleMetrics = {
  connections: CycleConnection[];
  linkedMain: number;
  recoveryPaths: number;
  anchorPartners: number;
  score: number;
  openingSupport: number;
};
export type CycleVariant = {
  id: string;
  title: string;
  deck: LabDeck;
  metrics: CycleMetrics;
  added: number[];
  removed: number[];
  source: string;
  markers: number[];
  routeNotes?: { it: string[]; en: string[] };
  validation?: (typeof CYCLE_VALIDATION)[number];
};
const keys = (d: LabDeck) =>
  JSON.stringify([...d.main].sort((a, b) => a - b)) +
  '|' +
  JSON.stringify([...d.extra].sort((a, b) => a - b));
const unique = (ids: readonly number[]) => [...new Set(ids)];
const cards = (ids: readonly number[], catalog: ReadonlyMap<number, LabCard>) =>
  ids.flatMap((id) => (catalog.has(id) ? [catalog.get(id)!] : []));
const cue = (id: number) => SUPPORT_INDEX[id];
const strength: Record<string, number> = {
  'summon-resource': 3,
  'summon-setup': 5,
  'alternate-summon': 7,
  'effect-lock': 7,
  'effect-cost-resource': 5,
  'lock-protection': 4,
  named: 2,
  resource: 2,
  'discard-effect': 5,
  'grave-setup': 4,
  'banish-cycle': 5,
  'detach-trigger': 5,
  'rankup-detach': 7,
  'material-reload': 6,
  'grave-return': 4,
  'destroy-cycle': 4,
  'discard-cost-trigger': 4,
};
const recoveryKinds = new Set(['grave-return', 'banish-cycle', 'material-reload', 'resource']);
const setupKinds = new Set([
  'summon-setup',
  'alternate-summon',
  'discard-effect',
  'grave-setup',
  'detach-trigger',
  'rankup-detach',
  'destroy-cycle',
  'discard-cost-trigger',
]);
const hasRole = (p: ReadonlyMap<number, SemanticCardProfile>, id: number, role: string) =>
  p.get(id)?.roles.some((x) => x === role) ?? false;
const freeBody = (c: LabCard) =>
  isMonster(c) &&
  !c.isExtraDeck &&
  (c.level ?? 0) <= 4 &&
  (c.level ?? 0) > 0 &&
  !/Ritual/i.test(c.type) &&
  !hasTrait(cue(c.id), S.cannotNormal) &&
  !HIGH_HAND_FRICTION.has(c.id);
function matchesMaterial(c: LabCard, x: LabCard) {
  const req = summonRequirement(x);
  return (
    req?.exact &&
    !c.isExtraDeck &&
    isMonster(c) &&
    c.level === req.level &&
    (!req.race || c.race === req.race) &&
    (!req.attribute || c.attribute === req.attribute)
  );
}
function materialCount(x: LabCard) {
  const r = summonRequirement(x);
  return r?.exact ? r.count : 9;
}
function enoughMaterials(main: LabCard[], x: LabCard) {
  const req = summonRequirement(x);
  return (
    !!req?.exact &&
    main.filter((c) => matchesMaterial(c, x)).length >= Math.max(req.count * 3, 6) &&
    main.filter((c) => matchesMaterial(c, x) && freeBody(c)).length >= Math.max(req.count, 3)
  );
}
function supportPresent(c: LabCard, main: LabCard[], extra: LabCard[]): boolean {
  if (OPPONENT_GATED_RECYCLERS.has(c.id)) return false;
  const q = cue(c.id);
  if (!q) return true;
  const own = main.concat(extra).filter((x) => x.id !== c.id);
  if (q.families?.length && !q.families.some((f) => own.some((x) => familyMatches(x, f))))
    return false;
  // Conditions from distinct zones are not assumed satisfied in play; this only checks inventory.
  const gates = q.gates ?? [];
  return gates.every(
    (g) =>
      !g.uncertain &&
      (g.zone === 'extra'
        ? extra
        : g.zone === 'hand' || g.zone === 'deck'
          ? main
          : main.concat(extra)
      ).filter((x) => x.id !== c.id && matchesResource(x, g, c.id)).length >= (g.min ?? 1),
  );
}
function productiveMaterial(c: LabCard, main: LabCard[], extra: LabCard[]) {
  // An unrestricted GY trigger alone is not useful: e.g. Laval Phlogis needs Laval monsters.
  return cycle(c.id, Cycle.anyGy) && supportPresent(c, main, extra) && !!cue(c.id);
}
/** An effect-derived link is a hypothesis, not a played combo. Rank-Up transfers bridge materials. */
function specialLink(
  a: LabCard,
  b: LabCard,
  main: LabCard[],
  extra: LabCard[],
  goal: LabCard,
  bridges: LabCard[],
): string | null {
  if (a.id === goal.id && a.id !== b.id) {
    const relation = resourceRelation(goal, b, main);
    if (relation) return relation;
  }
  if (a.id === b.id || !supportPresent(b, main, extra) || !supportPresent(a, main, extra))
    return null;
  if (
    a.id === goal.id &&
    cycle(a.id, Cycle.detach) &&
    productiveMaterial(b, main, extra) &&
    bridges.some((x) => extra.some((e) => e.id === x.id) && matchesMaterial(b, x))
  )
    return 'rankup-detach';
  if (/xyz/i.test(a.type) && cycle(a.id, Cycle.detach) && cycle(b.id, Cycle.refill)) {
    // Reborn attaches itself; other refill procedures can have empty-material or family costs.
    const gate = cue(b.id)?.gates?.some(
      (g) =>
        !g.uncertain &&
        g.kind === 'revive' &&
        g.zone === 'grave' &&
        g.monsterKinds?.includes('xyz') &&
        matchesResource(a, g, b.id),
    );
    const families = cue(b.id)?.families ?? [];
    if (
      gate ||
      OWN_MATERIAL_REFILL.has(b.id) ||
      (cycle(b.id, Cycle.emptyOnly) &&
        families.some((f) => main.filter((c) => c.id !== b.id && familyMatches(c, f)).length >= 2))
    )
      return 'material-reload';
  }
  if (cycle(a.id, Cycle.destroyOwn) && cycle(b.id, Cycle.destroyTrigger) && !b.isExtraDeck)
    return 'destroy-cycle';
  if (cycle(a.id, Cycle.genericDiscardCost) && cycle(b.id, Cycle.discardTriggerAny))
    return 'discard-cost-trigger';
  if (
    cue(a.id)?.gates?.some(
      (g) =>
        g.zone === 'grave' &&
        g.kind === 'revive' &&
        !g.uncertain &&
        matchesResource(b, g, a.id) &&
        main.concat(extra).filter((c) => c.id !== a.id && matchesResource(c, g, a.id)).length >=
          (g.min ?? 1),
    )
  )
    return 'grave-return';
  return null;
}
function addEdge(m: Map<string, CycleConnection>, a: number, b: number, kind: string) {
  const weight = strength[kind] ?? 0;
  if (!weight || a === b) return;
  const key = a + ':' + b + ':' + kind;
  if (!m.has(key)) m.set(key, { card: a, partner: b, kind, weight });
}
function analyze(
  deck: LabDeck,
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  bridges: LabCard[],
): CycleMetrics {
  const main = cards(deck.main, catalog),
    extra = cards(deck.extra, catalog),
    all = cards(unique([...deck.main, ...deck.extra]), catalog);
  const edges = new Map<string, CycleConnection>();
  const activeBridges = rankUpRoutes(goal, catalog).find(
    (r) => r.key === 'astral' && deck.main.includes(r.spell.id),
  )
    ? bridges
    : [];
  for (const a of all) {
    for (const l of fitLinks(a, main, extra))
      if (l.kind !== 'family-support') {
        const source = all.find((c) => c.id === l.sourceId),
          partner = all.find((c) => c.id === (l.sourceId === a.id ? l.partnerId : a.id));
        if (
          source &&
          partner &&
          supportPresent(source, main, extra) &&
          supportPresent(partner, main, extra)
        )
          addEdge(edges, l.sourceId, partner.id, l.kind);
      }
    for (const b of all) {
      const k = specialLink(a, b, main, extra, goal, activeBridges);
      if (k) addEdge(edges, a.id, b.id, k);
    }
  }
  const es = [...edges.values()];
  const adjacency = new Map<number, CycleConnection[]>();
  for (const e of es)
    for (const id of [e.card, e.partner]) {
      const a = adjacency.get(id) ?? [];
      a.push(e);
      adjacency.set(id, a);
    }
  const mainIds = unique(deck.main),
    linkedMain = mainIds.filter((id) => adjacency.has(id)).length;
  const anchorPartners = unique(
    es
      .filter((e) => e.card === goal.id || e.partner === goal.id)
      .map((e) => (e.card === goal.id ? e.partner : e.card)),
  ).length;
  // Count intermediate cards supported by both an entry/setup and a recovery operation.
  // This is a resource network proxy, not a legal sequence/FTK or a win estimate.
  const recoveryPaths = mainIds.filter((id) => {
    const a = adjacency.get(id) ?? [];
    return a.some((e) => setupKinds.has(e.kind)) && a.some((e) => recoveryKinds.has(e.kind));
  }).length;
  const nearAnchor = new Set<number>([goal.id]);
  for (let i = 0; i < 2; i++)
    for (const id of [...nearAnchor])
      for (const e of adjacency.get(id) ?? []) nearAnchor.add(e.card === id ? e.partner : e.card);
  const anchoredRecovery = mainIds.filter(
    (id) =>
      nearAnchor.has(id) &&
      (adjacency.get(id) ?? []).some((e) => setupKinds.has(e.kind)) &&
      (adjacency.get(id) ?? []).some((e) => recoveryKinds.has(e.kind)),
  ).length;
  const directWeight = Math.min(
    36,
    es
      .filter((e) => e.card === goal.id || e.partner === goal.id)
      .reduce((sum, e) => sum + e.weight, 0),
  );
  const weighted = mainIds.reduce(
    (sum, id) =>
      sum +
      Math.min(
        12,
        (adjacency.get(id) ?? []).reduce((s, e) => s + e.weight, 0),
      ),
    0,
  );
  const familyAffinity = goal.archetype
    ? unique(
        es
          .filter((e) => e.card === goal.id || e.partner === goal.id)
          .map((e) => (e.card === goal.id ? e.partner : e.card)),
      ).filter((id) => {
        const c = catalog.get(id)!;
        return familyMatches(
          c,
          goal
            .archetype!.toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim(),
        );
      }).length
    : 0;
  const starters = mainIds.filter(
    (id) => hasRole(profiles, id, 'starter') && freeBody(catalog.get(id)!),
  );
  const entryIds = new Set([...starters, ...mainIds.filter((id) => freeBody(catalog.get(id)!))]);
  let opening = 0;
  for (let i = 0; i < 384; i++) {
    const h = sampleOpening(deck.main, 64, i, 6);
    if (
      h.some((id) => entryIds.has(id)) &&
      h.some((id, j) =>
        h.some(
          (other, k) =>
            j !== k &&
            other !== id &&
            (adjacency.get(id) ?? []).some((e) => e.card === other || e.partner === other),
        ),
      )
    )
      opening++;
  }
  const openingSupport = opening / 384;
  return {
    connections: es.sort((a, b) => b.weight - a.weight || a.card - b.card || a.partner - b.partner),
    linkedMain,
    recoveryPaths,
    anchorPartners,
    openingSupport,
    score:
      weighted * 0.3 +
      6 * directWeight +
      35 * familyAffinity +
      16 * anchoredRecovery +
      6 * recoveryPaths +
      30 * openingSupport,
  };
}
function delta(from: readonly number[], to: readonly number[]) {
  const remain = bag(from);
  return to.filter((id) => {
    const n = remain.get(id) ?? 0;
    if (n) {
      remain.set(id, n - 1);
      return false;
    }
    return true;
  });
}
function markers(
  deck: LabDeck,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  catalog: ReadonlyMap<number, LabCard>,
) {
  // Only cards with starter label and plausible independent Normal deployment; no generic label fabricated.
  return unique(deck.main).filter(
    (id) => hasRole(profiles, id, 'starter') && freeBody(catalog.get(id)!),
  );
}
const same = (a: LabCard, b: LabCard) => a.name.toLowerCase() === b.name.toLowerCase();
export function generateCycleVariants(
  goal: LabCard,
  base: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  refs: readonly ReferenceDeck[],
): { baseline: CycleMetrics; variants: CycleVariant[] } {
  if (deckErrors(base, catalog).length)
    return {
      baseline: {
        connections: [],
        linkedMain: 0,
        recoveryPaths: 0,
        anchorPartners: 0,
        openingSupport: 0,
        score: 0,
      },
      variants: [],
    };
  const routes = rankUpRoutes(goal, catalog),
    astral = routes.find((r) => r.key === 'astral');
  // Restrict donor adaptation to a structurally supported generic rank route; native
  // fusion/synchro/typed Xyz keep their established recipe (variants edit only Main).
  const bridges = (astral?.targets ?? []).filter((x) => {
    const r = summonRequirement(x);
    return r?.exact && r.level === 4 && !r.race && !r.attribute && r.count <= 3;
  });
  const available = cards([...base.main, ...base.extra], catalog);
  const baseline = analyze(base, goal, catalog, profiles, bridges);
  const pool = [...catalog.values()].filter((c) => !c.isExtraDeck && !same(c, goal));
  // Scan entire legal pool; direct effects/materials, not just archetype name or co-presence.
  const anchorScores = new Map<number, number>();
  for (const c of pool) {
    let score = 0;
    if (
      cycle(goal.id, Cycle.detach) &&
      cycle(c.id, Cycle.anyGy) &&
      bridges.some((x) => matchesMaterial(c, x))
    )
      score += 14;
    if (cycle(goal.id, Cycle.detach) && cycle(c.id, Cycle.refill)) score += 5;
    const main = goal.isExtraDeck ? [c, ...available.filter((x) => !x.isExtraDeck)] : [goal, c],
      extra = goal.isExtraDeck ? [goal, ...bridges] : [];
    for (const l of fitLinks(c, main, extra).filter(
      (l) => l.partnerId === goal.id && l.kind !== 'family-support',
    ))
      score += strength[l.kind] ?? 0;
    const direct =
      specialLink(goal, c, main, extra, goal, bridges) ??
      specialLink(c, goal, main, extra, goal, bridges);
    if (direct) score += strength[direct] ?? 0;
    if (score) anchorScores.set(c.id, score);
  }
  const candidates: CycleVariant[] = [];
  const seen = new Set([keys(base)]);
  const submit = (deck: LabDeck, source: string, title: string) => {
    const key = keys(deck);
    if (
      seen.has(key) ||
      deckErrors(deck, catalog).length ||
      !namedGoalInventory(goal, deck, catalog)
    )
      return;
    seen.add(key);
    if (!(goal.isExtraDeck ? deck.extra : deck.main).includes(goal.id)) return;
    const metrics = analyze(deck, goal, catalog, profiles, bridges);
    for (const id of unique(delta(base.main, deck.main))) {
      const card = catalog.get(id)!;
      if (
        (source === 'pool' || title.includes(' + ')) &&
        !base.main.includes(id) &&
        !supportPresent(card, cards(deck.main, catalog), cards(deck.extra, catalog)) &&
        (source === 'pool' || title.endsWith(card.name))
      )
        return;
    }
    // Do not reward a pile of isolated techs or a nominally summoned boss without cooperation.
    if (
      metrics.anchorPartners < Math.max(1, baseline.anchorPartners) ||
      metrics.recoveryPaths < baseline.recoveryPaths ||
      metrics.score <= baseline.score ||
      metrics.openingSupport + 0.12 < baseline.openingSupport
    )
      return;
    if (
      source.startsWith('pool-family:') &&
      !metrics.connections.some(
        (e) =>
          (e.card === goal.id && unique(delta(base.main, deck.main)).includes(e.partner)) ||
          (e.partner === goal.id && unique(delta(base.main, deck.main)).includes(e.card)),
      )
    )
      return;
    const added = delta(base.main, deck.main),
      removed = delta(deck.main, base.main);
    if (!added.length) return;
    candidates.push({
      id: source + ':' + candidates.length,
      title,
      deck,
      metrics,
      added,
      removed,
      source,
      markers: markers(deck, profiles, catalog),
      validation: CYCLE_VALIDATION.find(
        (v) => v.reference === keys(base) && v.variant === keys(deck),
      ),
    });
  };
  // Independently discover packages across the whole pool. A family is merely the
  // target domain of an observed effect, never sufficient on its own. Search,
  // materials and GY return must collaborate before a package is grafted.
  const baseMainCards = cards(base.main, catalog),
    baseExtraCards = cards(base.extra, catalog);
  const familySeeds = pool
    .filter(
      (c) => (anchorScores.get(c.id) ?? 0) >= 5 && cue(c.id)?.families?.length && isMonster(c),
    )
    .sort((a, b) => (anchorScores.get(b.id) ?? 0) - (anchorScores.get(a.id) ?? 0) || a.id - b.id);
  const triedFamilies = new Set<string>();
  for (const seed of familySeeds.slice(0, 48))
    for (const family of cue(seed.id)?.families ?? []) {
      if (triedFamilies.has(family) || triedFamilies.size >= 8) continue;
      triedFamilies.add(family);
      const group = pool.filter(
        (c) => familyMatches(c, family) || cue(c.id)?.families?.includes(family),
      );
      const related = group.filter(
        (c) =>
          c.id !== seed.id &&
          (!isMonster(c) || freeBody(c)) &&
          !!cue(c.id) &&
          (hasTrait(cue(c.id), S.deckGraveConsumer) ||
            hasTrait(cue(c.id), S.graveConsumer) ||
            cycle(c.id, Cycle.refill) ||
            cue(c.id)?.gates?.some(
              (g) => ['search', 'summon', 'revive'].includes(g.kind ?? '') && !g.uncertain,
            )),
      );
      const inventory = [seed, ...related];
      const scored = related
        .map((c) => ({
          c,
          score:
            fitLinks(c, inventory, baseExtraCards)
              .filter((l) => l.kind !== 'family-support')
              .reduce((n, l) => n + (strength[l.kind] ?? 0), 0) +
            (cycle(c.id, Cycle.refill) ? 8 : 0) +
            (anchorScores.get(c.id) ?? 0),
        }))
        .filter((x) => x.score >= 4)
        .sort((a, b) => b.score - a.score || a.c.id - b.c.id);
      // Distinct roles; no six cards that all fill the same slot.
      const independentStarter = [seed, ...group].find(
        (c) =>
          freeBody(c) &&
          hasRole(profiles, c.id, 'starter') &&
          cue(c.id)?.gates?.some(
            (g) => g.zone === 'deck' && ['search', 'summon'].includes(g.kind ?? '') && !g.uncertain,
          ),
      );
      if (!independentStarter) continue;
      // A family that only becomes live AFTER the chosen boss is not independent.
      // Derive the natural family core from its actual starter, rather than a fixed boss mapping.
      if (
        goal.isExtraDeck &&
        goal.archetype &&
        familyMatches(
          independentStarter,
          goal.archetype
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim(),
        )
      ) {
        const natural = planAnchor(independentStarter, catalog, profiles, refs);
        if (natural.deck?.extra.includes(goal.id))
          submit(cloneDeck(natural.deck), 'starter-family:' + family, family + ' / starter core');
      }
      const entry = scored.find(
        (x) =>
          isMonster(x.c) &&
          !cycle(x.c.id, Cycle.refill) &&
          x.c.id !== independentStarter.id &&
          hasTrait(cue(x.c.id), S.deckGraveConsumer),
      )?.c;
      const refill = scored.find((x) => cycle(x.c.id, Cycle.refill))?.c;
      const recovery = scored.find(
        (x) =>
          !isMonster(x.c) &&
          cue(x.c.id)?.gates?.some(
            (g) => g.zone === 'grave' && g.kind === 'revive' && !g.uncertain,
          ),
      )?.c;
      const search = scored.find(
        (x) =>
          !isMonster(x.c) &&
          cue(x.c.id)?.gates?.some((g) => g.zone === 'deck' && g.kind === 'search' && !g.uncertain),
      )?.c;
      const packageCards = [seed, independentStarter, entry, refill, recovery, search].filter(
        (c): c is LabCard => !!c,
      );
      if (unique(packageCards.map((c) => c.id)).length < 3) continue;
      const pack = unique(packageCards.map((c) => c.id)).flatMap(
        (id) =>
          Array(
            Math.min(
              catalog.get(id)!.max,
              id === seed.id || id === independentStarter.id ? 3 : cycle(id, Cycle.refill) ? 1 : 2,
            ),
          ).fill(id) as number[],
      );
      if (
        !pack.every((id) =>
          supportPresent(catalog.get(id)!, cards([...base.main, ...pack], catalog), baseExtraCards),
        )
      )
        continue;
      let deck = cloneDeck(base);
      let valid = true;
      for (const id of pack) {
        if (deck.main.filter((x) => x === id).length >= pack.filter((x) => x === id).length)
          continue;
        const target = catalog.get(id)!;
        const cut = unique(deck.main)
          .filter(
            (x) =>
              !pack.includes(x) &&
              deck.main.filter((id) => id === x).length > 1 &&
              !['Dark Hole', 'Book of Moon', 'Solemn Warning', 'Soul Charge'].includes(
                catalog.get(x)!.name,
              ) &&
              x !== goal.id &&
              !/^Rank-Up-Magic/i.test(catalog.get(x)!.name) &&
              isMonster(catalog.get(x)!) === isMonster(target) &&
              (!isMonster(target) || catalog.get(x)!.level === target.level),
          )
          .sort(
            (a, b) =>
              fitLinks(catalog.get(a)!, baseMainCards, baseExtraCards).filter(
                (l) => l.kind !== 'family-support',
              ).length -
                fitLinks(catalog.get(b)!, baseMainCards, baseExtraCards).filter(
                  (l) => l.kind !== 'family-support',
                ).length || a - b,
          );
        const next = cut.map((x) => editDeck(deck, 'main', id, x, catalog)).find(Boolean);
        if (!next) {
          valid = false;
          break;
        }
        deck = next;
      }
      if (valid) submit(deck, 'pool-family:' + family, family + ' / discovered package');
    }
  const donorScore = (r: ReferenceDeck) => {
    const ids = unique(r.main);
    return (
      ids.reduce((s, id) => {
        const c = catalog.get(id)!;
        const main = cards(r.main, catalog),
          extra = cards(r.extra, catalog);
        return (
          s +
          (supportPresent(c, main, extra) ? (anchorScores.get(id) ?? 0) : 0) +
          (productiveMaterial(c, main, extra) && cue(id)?.gates?.some((g) => g.kind === 'search')
            ? 12
            : 0)
        );
      }, 0) +
      ids.filter(
        (id) =>
          cycle(id, Cycle.anyGy) ||
          cycle(id, Cycle.banishedRecover) ||
          hasTrait(cue(id), S.deckGraveConsumer),
      ).length
    );
  };
  const directReq = summonRequirement(goal);
  const donorRows = refs
    .filter((r) => {
      if (deckErrors(r, catalog).length) return false;
      if (!goal.isExtraDeck) return r.main.includes(goal.id);
      if (!/xyz/i.test(goal.type)) return r.extra.includes(goal.id);
      const main = cards(r.main, catalog);
      if (bridges.length)
        return (
          bridges.some((x) => enoughMaterials(main, x)) &&
          unique(r.main).some((id) => (anchorScores.get(id) ?? 0) >= 10)
        );
      return directReq?.exact
        ? enoughMaterials(main, goal) &&
            (r.extra.includes(goal.id) ||
              unique(r.main).some((id) => (anchorScores.get(id) ?? 0) >= 5))
        : r.extra.includes(goal.id);
    })
    .map((r) => ({
      r,
      score:
        donorScore(r) +
        (goal.archetype && cycle(goal.id, Cycle.banishedRecover)
          ? unique(r.main).filter((id) => {
              const c = catalog.get(id)!;
              return (
                cycle(id, Cycle.selfBanish) &&
                familyMatches(
                  c,
                  goal
                    .archetype!.toLowerCase()
                    .replace(/[^a-z0-9]+/g, ' ')
                    .trim(),
                ) &&
                (c.level ?? 99) <= 4
              );
            }).length * 25
          : 0),
    }))
    .sort((a, b) => b.score - a.score || a.r.id.localeCompare(b.r.id));
  const familyCounts = new Map<string, number>();
  for (const { r } of donorRows.slice(0, 40)) {
    const family = r.archetype ?? r.name;
    const count = familyCounts.get(family) ?? 0;
    if (count >= 3 || (familyCounts.size >= 8 && !familyCounts.has(family))) continue;
    familyCounts.set(family, count + 1);
    let deck = cloneDeck(r);
    deck.side = [];
    const donorCards = cards(deck.main, catalog),
      donorExtra = cards(deck.extra, catalog);
    const linkCount = (c: LabCard) =>
      fitLinks(c, donorCards, donorExtra)
        .filter((l) => l.kind !== 'family-support')
        .reduce((s, l) => s + (strength[l.kind] ?? 0), 0) +
      (anchorScores.get(c.id) ?? 0) * 2;
    const conflicts = (c: LabCard) => goal.isExtraDeck && /^Skill Drain$/i.test(c.name);
    const cuts = unique(deck.main)
      .map((id) => catalog.get(id)!)
      .filter((c) => !same(c, goal) && !isMonster(c) && !/^Rank-Up-Magic/i.test(c.name))
      .sort(
        (a, b) =>
          Number(conflicts(b)) - Number(conflicts(a)) || linkCount(a) - linkCount(b) || a.id - b.id,
      );
    const replace = (section: 'main' | 'extra', id: number, protect: number[]) => {
      if (deck[section].includes(id) && section === 'extra') return true;
      const limit = section === 'main' ? 40 : 15;
      if (deck[section].length < limit) {
        const next = editDeck(deck, section, id, null, catalog);
        if (next) {
          deck = next;
          return true;
        }
      }
      const count = bag(deck[section]);
      const choices =
        section === 'main'
          ? cuts.map((c) => c.id)
          : unique(deck.extra).sort(
              (a, b) =>
                count.get(b)! - count.get(a)! ||
                linkCount(catalog.get(a)!) - linkCount(catalog.get(b)!) ||
                a - b,
            );
      for (const remove of choices) {
        if (protect.includes(remove) || !deck[section].includes(remove) || remove === id) continue;
        const next = editDeck(deck, section, id, remove, catalog);
        if (next) {
          deck = next;
          return true;
        }
      }
      return false;
    };
    if (goal.isExtraDeck && bridges.length && astral) {
      const bridge = bridges
        .filter((x) => enoughMaterials(donorCards, x))
        .sort(
          (a, b) =>
            Number(deck.extra.includes(b.id)) - Number(deck.extra.includes(a.id)) ||
            materialCount(a) - materialCount(b) ||
            a.id - b.id,
        )[0];
      if (
        !bridge ||
        !replace('extra', goal.id, [bridge.id]) ||
        !replace('extra', bridge.id, [goal.id])
      )
        continue;
      const n = Math.min(3, astral.spell.max);
      let good = true;
      while (deck.main.filter((id) => id === astral.spell.id).length < n) {
        if (!replace('main', astral.spell.id, [])) {
          good = false;
          break;
        }
      }
      if (!good) continue;
    } else if (goal.isExtraDeck && directReq?.exact && !deck.extra.includes(goal.id)) {
      if (!replace('extra', goal.id, [])) continue;
    }
    if (goal.isExtraDeck && deck.main.some((id) => conflicts(catalog.get(id)!))) continue;
    submit(deck, r.id, family + ' / cycle');
    // From full pool, add one directly connected replenishment/trigger only when actual
    // partner evidence improves the new deck. Preserve the donor rather than overfit dozens of slots.
    const techs = pool
      .filter(
        (c) =>
          (anchorScores.get(c.id) ?? 0) >= 5 &&
          !deck.main.includes(c.id) &&
          supportPresent(c, cards([...deck.main, c.id], catalog), cards(deck.extra, catalog)) &&
          !profiles.get(c.id)?.outcomes.includes('negate_effect') &&
          (!isMonster(c) || freeBody(c)),
      )
      .sort((a, b) => (anchorScores.get(b.id) ?? 0) - (anchorScores.get(a.id) ?? 0) || a.id - b.id)
      .slice(0, 5);
    for (const tech of techs) {
      const previous = deck;
      deck = cloneDeck(previous);
      if (replace('main', tech.id, [goal.id])) submit(deck, r.id, family + ' + ' + tech.name);
      deck = previous;
    }
  }
  // Also evolve the incumbent with directly relevant full-pool candidates. One legal
  // swap at a time; no arbitrary cut of starter, material body or interaction package.
  const baseMain = cards(base.main, catalog),
    baseExtra = cards(base.extra, catalog);
  const cutIds = unique(base.main)
    .filter(
      (id) =>
        id !== goal.id &&
        !/^Rank-Up-Magic/i.test(catalog.get(id)!.name) &&
        !isMonster(catalog.get(id)!) &&
        !cue(id)?.gates?.length &&
        !hasRole(profiles, id, 'starter'),
    )
    .sort(
      (a, b) =>
        fitLinks(catalog.get(a)!, baseMain, baseExtra).length -
          fitLinks(catalog.get(b)!, baseMain, baseExtra).length || a - b,
    )
    .slice(0, 4);
  const techs = pool
    .filter(
      (c) =>
        (anchorScores.get(c.id) ?? 0) >= 5 &&
        !isMonster(c) &&
        supportPresent(c, [...baseMain, c], baseExtra) &&
        !profiles.get(c.id)?.outcomes.includes('negate_effect'),
    )
    .sort((a, b) => (anchorScores.get(b.id) ?? 0) - (anchorScores.get(a.id) ?? 0) || a.id - b.id)
    .slice(0, 8);
  for (const add of techs)
    for (const cut of cutIds) {
      const next = editDeck(base, 'main', add.id, cut, catalog);
      if (next) submit(next, 'pool', add.name + ' / cycle');
    }
  candidates.sort(
    (a, b) =>
      b.metrics.score - a.metrics.score ||
      b.metrics.openingSupport - a.metrics.openingSupport ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  );
  const distinct: CycleVariant[] = [];
  for (const c of candidates) {
    if (
      distinct.some(
        (x) =>
          x.source === c.source ||
          x.title.split(' / ')[0].split(' + ')[0] === c.title.split(' / ')[0].split(' + ')[0],
      )
    )
      continue;
    distinct.push(c);
    if (distinct.length === 3) break;
  }
  return { baseline, variants: distinct };
}
export function cyclicPlan(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  refs: readonly ReferenceDeck[],
): {
  reference: AnchorPlan;
  recommendation: CycleVariant | null;
  baseline: CycleMetrics | null;
  variants: CycleVariant[];
} {
  const reference = planAnchor(goal, catalog, profiles, refs);
  if (!reference.deck) return { reference, recommendation: null, baseline: null, variants: [] };
  const routes = resourceRoutePlans(goal, catalog, profiles, refs);
  if (routes[0]?.deck && keys(routes[0].deck) === keys(reference.deck)) {
    const baseline = analyze(reference.deck, goal, catalog, profiles, []);
    const variants: CycleVariant[] = routes.slice(1).flatMap((route, i) => {
      if (!route.deck || !reference.deck) return [];
      return [
        {
          id: 'resource-route-' + goal.id + '-' + i,
          title: route.referenceName ?? 'Alternative resource route',
          deck: route.deck,
          metrics: analyze(route.deck, goal, catalog, profiles, []),
          added: delta(reference.deck.main, route.deck.main),
          removed: delta(route.deck.main, reference.deck.main),
          source: 'resource-route:' + (route.referenceName ?? i),
          markers: route.markers,
          routeNotes: { it: route.notes, en: route.englishNotes ?? route.notes },
        },
      ];
    });
    return { reference, recommendation: null, baseline, variants };
  }
  const result = generateCycleVariants(goal, reference.deck, catalog, profiles, refs);
  // Prefer a newly discovered coherent module over replacing an entire known deck
  // until paired CPU results are available. Donors remain visible alternatives.
  const discovered =
    result.variants.find((v) => v.source.startsWith('starter-family:')) ??
    result.variants.find((v) => v.source.startsWith('pool-family:'));
  return { reference, recommendation: discovered ?? result.variants[0] ?? null, ...result };
}
