import type { LabDeck, LabCard, ReferenceDeck, Candidate } from './deck.models';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import { bag, deckCopyName } from './deck-rules';
import { rankUpRoutes } from './rank-up';
import { SUPPORT_INDEX } from './support-index.generated';
import {
  type ResourceFilter,
  type SupportCue,
  SupportTrait as S,
  hasTrait,
  familyMatches,
  isMonster,
  matchesResource,
  nameKey,
  selectiveFilter,
  targetCount,
} from './support-model';

const generic = new Set([
  5318639, 14087893, 97268402, 23434538, 24508238, 94192409, 53582587, 18144507, 14558127, 12580477,
]);
const broadFamily = new Set([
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
const cue = (id: number): SupportCue | undefined => SUPPORT_INDEX[id];
const familyCodes = (c: LabCard) => new Set((c.setcodes ?? []).map((x) => x & 0xfff));
const byId = (catalog: ReadonlyMap<number, LabCard>, ids: readonly number[]) =>
  ids.map((id) => catalog.get(id)).filter((c): c is LabCard => !!c);
const uniqueCards = (cards: readonly LabCard[]) => [
  ...new Map(cards.map((c) => [c.id, c])).values(),
];

export type SupportAssessment = {
  direct: boolean;
  family: boolean;
  positiveFamily: boolean;
  resourceFit: boolean;
  discardEffect: boolean;
  discardProvider: boolean;
  graveSetup: boolean;
  graveSources: number;
  dependencyMissing: boolean;
  discardCost: boolean;
  conditional: boolean;
  /** A suggestion currently supported only by a missing named/archetypal requirement.
   * This excludes a recommendation, not the card from the legal pool. */
  ungrounded: boolean;
  count: number;
};

/** Deck composition is a resource inventory, not a live duel state. */
function makeContext(
  d: LabDeck,
  anchor: number | null,
  catalog: ReadonlyMap<number, LabCard>,
  global: ReadonlyMap<number, number>,
  corpusSize: number,
) {
  const focus = anchor == null ? undefined : catalog.get(anchor);
  const main = byId(catalog, d.main),
    extra = byId(catalog, d.extra);
  if (focus && !main.some((c) => c.id === focus.id) && !extra.some((c) => c.id === focus.id))
    (focus.isExtraDeck ? extra : main).push(focus);
  const cards = uniqueCards([...main, ...extra]);
  const ids = new Set(cards.map((c) => c.id));
  const names = new Map<string, number>(),
    codes = new Map<number, number>();
  const rawFamilyCounts = new Map<string, Set<number>>();
  const chaosFocus = !!focus && /^Number C\d+:|^CXyz\b/i.test(focus.name);
  // Individual staple families and a splash do not define the engine.
  for (const c of main) {
    const a = nameKey(c.archetype ?? '');
    if (a && familyMatches(c, a) && !broadFamily.has(a) && !(chaosFocus && a === 'chaos')) {
      names.set(a, (names.get(a) ?? 0) + 1);
      const members = rawFamilyCounts.get(a) ?? new Set<number>();
      members.add(c.id);
      rawFamilyCounts.set(a, members);
    }
    for (const f of familyCodes(c)) codes.set(f, (codes.get(f) ?? 0) + 1);
  }
  const dominant = new Set(
    [...names]
      .filter(([a, n]) => n >= 3 && (rawFamilyCounts.get(a)?.size ?? 0) >= 2)
      .map(([a]) => a),
  );
  if (focus) {
    const a = nameKey(focus.archetype ?? '');
    if (a && familyMatches(focus, a) && !broadFamily.has(a) && !chaosFocus) dominant.add(a);
    for (const f of cue(focus.id)?.families ?? []) if (!broadFamily.has(f)) dominant.add(f);
  }
  // Strong true setcode overlap is weaker than a positive textual relationship.
  // For a Number C goal, the broad Chaos grouping is not a deck engine.
  const dominantCodes = new Set(
    chaosFocus ? [] : [...codes].filter(([, n]) => n >= 4).map(([f]) => f),
  );
  const relevant = cards.filter(
    (c) =>
      c.id === anchor ||
      (!generic.has(c.id) &&
        ((global.get(c.id) ?? 0) < Math.max(1, corpusSize * 0.3) ||
          [...dominant].some((f) => familyMatches(c, f)))),
  );
  // Avoid one-off support spells becoming major engines simply because they
  // happen to be present in a full list.
  const relevantMain = uniqueCards(
    main.filter(
      (c) =>
        isMonster(c) &&
        (c.id === anchor || [...dominant].some((f) => familyMatches(c, f)) || !generic.has(c.id)),
    ),
  );
  const resourcesFor = (g: ResourceFilter) =>
    g.zone === 'deck' || g.zone === 'hand' || (g.zone === 'grave' && g.kind === 'search')
      ? main
      : g.zone === 'extra'
        ? extra
        : [...main, ...extra];
  const graveUsers = relevantMain.filter(
    (c) =>
      hasTrait(cue(c.id), S.deckGraveConsumer) &&
      (!hasTrait(cue(c.id), S.discardConsumer) || hasTrait(cue(c.id), S.selfSpecial)) &&
      (!cue(c.id)?.gates?.length ||
        cue(c.id)?.gates?.some((g) => targetCount(g, resourcesFor(g), c.id) >= (g.min ?? 1))),
  );
  const discardUsers = relevantMain.filter((c) => hasTrait(cue(c.id), S.discardConsumer));
  const discardProviders = main.filter((c) => hasTrait(cue(c.id), S.discardEffect));
  const graveProviders = main.filter(
    (c) => hasTrait(cue(c.id), S.deckToGrave) || hasTrait(cue(c.id), S.randomMill),
  );
  const emptyHandCore =
    uniqueCards(main.filter((c) => hasTrait(cue(c.id), S.emptyHand))).length >= 2 ||
    (!!focus && hasTrait(cue(focus.id), S.emptyHand));
  return {
    focus,
    main,
    extra,
    cards,
    ids,
    dominant,
    dominantCodes,
    relevant,
    graveUsers,
    discardUsers,
    discardProviders,
    graveProviders,
    emptyHandCore,
    chaosFocus,
  };
}
type Context = ReturnType<typeof makeContext>;
function inventory(ctx: Context, g: ResourceFilter) {
  if (g.zone === 'deck' || g.zone === 'hand' || (g.zone === 'grave' && g.kind === 'search'))
    return ctx.main;
  if (g.zone === 'extra') return ctx.extra;
  return [...ctx.main, ...ctx.extra];
}
function providerMatches(provider: LabCard, consumer: LabCard, kind: 'discards' | 'sends') {
  return (cue(provider.id)?.[kind] ?? []).some((f) => matchesResource(consumer, f, provider.id));
}
function inspect(c: LabCard, ctx: Context): SupportAssessment {
  const support = cue(c.id),
    focus = ctx.focus;
  const direct =
    (support?.named ?? []).some((id) => ctx.ids.has(id) && id !== c.id) ||
    ctx.relevant.some((a) => a.id !== c.id && cue(a.id)?.named?.includes(c.id));
  const family =
    (!ctx.chaosFocus && [...ctx.dominant].some((f) => familyMatches(c, f))) ||
    [...familyCodes(c)].some((x) => ctx.dominantCodes.has(x));
  const positiveFamily =
    (support?.families ?? []).some(
      (f) => !broadFamily.has(f) && (ctx.dominant.has(f) || (!!focus && familyMatches(focus, f))),
    ) ||
    (!!focus &&
      (cue(focus.id)?.families ?? []).some((f) => !broadFamily.has(f) && familyMatches(c, f))) ||
    ctx.relevant.some(
      (a) =>
        a.id !== c.id &&
        [...ctx.dominant].some((f) => familyMatches(a, f)) &&
        (cue(a.id)?.families ?? []).some((f) => !broadFamily.has(f) && familyMatches(c, f)),
    );
  const gates = support?.gates ?? [];
  const observations = gates.map((g) => ({ g, n: targetCount(g, inventory(ctx, g), c.id) }));
  const matching = observations.filter(({ g, n }) => n >= (g.min ?? 1));
  const missing = observations.filter(({ g, n }) => n < (g.min ?? 1));
  // Search/SS targets and resources actually present in the deck, not
  // opponent-only mentions or "except X" in effect text.
  const resourceFit = matching.some(
    ({ g, n }) =>
      selectiveFilter(g) &&
      !g.uncertain &&
      (n >= 2 || (!!focus && matchesResource(focus, g, c.id)) || !!g.named?.length),
  );
  const missedNamed = missing.some(({ g }) => !!g.named?.length || !!g.families?.length);
  // Missing all restrictive targets is a strong reason to defer a card. A
  // cost or another effect may still be useful, so don't globally ban it.
  const dependencyMissing = missing.length > 0;
  const emptyHandMismatch = hasTrait(support, S.emptyHand) && !ctx.emptyHandCore;
  const possibleWithCurrentCore = !observations.length || matching.length > 0;
  const providesDiscard =
    possibleWithCurrentCore &&
    hasTrait(support, S.discardEffect) &&
    ctx.discardUsers.some((a) => a.id !== c.id && providerMatches(c, a, 'discards'));
  const consumesDiscard =
    possibleWithCurrentCore &&
    hasTrait(support, S.discardConsumer) &&
    ctx.discardProviders.some((a) => a.id !== c.id && providerMatches(a, c, 'discards'));
  const discardEffect = providesDiscard || consumesDiscard;
  const discardCost =
    hasTrait(support, S.discardCost) && ctx.discardUsers.length > 0 && !providesDiscard;
  // A direct send can prepare a GY effect, but cannot activate a
  // discard-by-effect trigger. Random mill alone is not target evidence.
  const sendCount =
    possibleWithCurrentCore && hasTrait(support, S.deckToGrave)
      ? ctx.graveUsers.filter((a) => a.id !== c.id && providerMatches(c, a, 'sends')).length
      : 0;
  const receiveCount =
    possibleWithCurrentCore &&
    hasTrait(support, S.deckGraveConsumer) &&
    (!hasTrait(support, S.discardConsumer) || hasTrait(support, S.selfSpecial))
      ? ctx.graveProviders.filter(
          (a) =>
            a.id !== c.id && hasTrait(cue(a.id), S.deckToGrave) && providerMatches(a, c, 'sends'),
        ).length
      : 0;
  const graveSources = sendCount + receiveCount;
  const graveSetup = graveSources > 0;
  const ungrounded =
    (missedNamed || emptyHandMismatch || (observations.length > 0 && matching.length === 0)) &&
    !direct &&
    !family &&
    !positiveFamily &&
    !resourceFit;
  const conditional =
    dependencyMissing ||
    emptyHandMismatch ||
    matching.some(
      ({ g, n }) =>
        g.uncertain ||
        n < 2 ||
        g.kind === 'revive' ||
        g.kind === 'summon' ||
        g.kind === 'cost' ||
        g.zone === 'field',
    ) ||
    hasTrait(support, S.summonRestriction) ||
    hasTrait(support, S.cannotNormal) ||
    discardCost ||
    providesDiscard ||
    (graveSetup && graveSources < 2) ||
    (hasTrait(support, S.graveConsumer) &&
      !graveSetup &&
      !discardEffect &&
      !family &&
      !positiveFamily);
  return {
    direct,
    family,
    positiveFamily,
    resourceFit,
    discardEffect,
    discardProvider: providesDiscard,
    graveSetup,
    graveSources,
    dependencyMissing,
    discardCost,
    conditional,
    ungrounded,
    count: matching.reduce((n, x) => n + x.n, 0),
  };
}

/** Public diagnostic for tests and future explanatory surfaces. No live-state claims. */
export function assessSupport(
  c: LabCard,
  d: LabDeck,
  anchor: number | null,
  catalog: ReadonlyMap<number, LabCard>,
): SupportAssessment {
  return inspect(c, makeContext(d, anchor, catalog, new Map(), 0));
}

export function recommend(
  d: LabDeck,
  anchor: number | null,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  corpus: readonly ReferenceDeck[],
  section: 'main' | 'extra',
  rogue = true,
  limit = 24,
): Candidate[] {
  const owned = bag([...d.main, ...d.extra, ...d.side]);
  const ownedNames = new Map<string, number>();
  for (const [id, n] of owned) {
    const card = catalog.get(id);
    const name = card ? deckCopyName(card) : null;
    if (name) ownedNames.set(name, (ownedNames.get(name) ?? 0) + n);
  }
  const global = new Map<number, number>();
  const refs = corpus.map((ref) => ({ ref, ids: new Set([...ref.main, ...ref.extra]) }));
  for (const r of refs) for (const id of r.ids) global.set(id, (global.get(id) ?? 0) + 1);
  const ctx = makeContext(d, anchor, catalog, global, corpus.length);
  if (!ctx.cards.length) return [];
  // Co-presence is evidence only when the reference has relevant anchors.
  // Downweight common staples and cap this signal so it can't outrank
  // compatible named effects or real material routes on its own.
  const neighbors = refs
    .map((x) => ({
      ...x,
      score: ctx.relevant.reduce(
        (sum, c) =>
          sum +
          (x.ids.has(c.id)
            ? (c.id === anchor ? 5 : 1) *
              (1 + Math.log((corpus.length + 1) / (1 + (global.get(c.id) ?? 0))))
            : 0),
        0,
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.ref.id.localeCompare(b.ref.id))
    .slice(0, 40);
  const support = new Map<number, number>();
  for (const x of neighbors) for (const id of x.ids) support.set(id, (support.get(id) ?? 0) + 1);
  const routeList = rankUpRoutes(ctx.focus, catalog);
  const explicit = new Set(routeList.flatMap((r) => [r.spell.id, ...r.targets.map((c) => c.id)]));
  const out: Candidate[] = [];
  for (const c of catalog.values()) {
    if (
      (section === 'extra') !== !!c.isExtraDeck ||
      (ownedNames.get(deckCopyName(c)) ?? 0) >= c.max
    )
      continue;
    const pr = profiles.get(c.id),
      h = support.get(c.id) ?? 0,
      globalHits = global.get(c.id) ?? 0;
    const route = explicit.has(c.id),
      a = inspect(c, ctx);
    // An absent named/engine prerequisite cannot be rescued by generic
    // similarities or tournament co-presence alone. Keep real explicit paths,
    // a demonstrable independent discard/Graveyard interaction, and copies
    // the player deliberately owns; mark uncertainty instead of banning a card.
    if (a.ungrounded && !route && !a.discardEffect && !a.graveSetup && !owned.has(c.id)) continue;
    const sameLevel =
      !!ctx.focus &&
      !ctx.focus.isExtraDeck &&
      section === 'main' &&
      isMonster(c) &&
      isMonster(ctx.focus) &&
      ctx.focus.level != null &&
      c.level === ctx.focus.level &&
      c.race === ctx.focus.race &&
      !hasTrait(cue(c.id), S.cannotNormal);
    const recurrent = h >= 2;
    const ownedCopy = owned.has(c.id);
    // No blanket "both cards search/destroy" or outcome/trigger intersection.
    const real =
      route ||
      a.direct ||
      a.family ||
      a.positiveFamily ||
      a.resourceFit ||
      a.discardEffect ||
      a.graveSetup;
    if (!real && !sameLevel && !recurrent && !ownedCopy) continue;
    const lift = (h + 0.5) / (neighbors.length + 1) / ((globalHits + 0.5) / (corpus.length + 1));
    const coScore = recurrent
      ? Math.min(3.2, Math.log1p(h) * Math.min(1.4, Math.max(0.35, lift)))
      : 0;
    let score =
      (route ? 24 : 0) +
      (a.direct ? 9 : 0) +
      (a.positiveFamily ? 5.5 : 0) +
      (a.family ? 2.75 : 0) +
      (a.resourceFit ? 3.5 : 0) +
      (a.discardProvider ? 10 : a.discardEffect ? 5 : 0) +
      (a.graveSetup ? Math.min(3.2, 1.3 * a.graveSources) : 0) +
      (sameLevel ? 0.6 : 0) +
      coScore +
      (ownedCopy ? 0.5 : 0);
    if (a.dependencyMissing && !route) score *= 0.48;
    if (a.ungrounded && !route) score *= 0.25;
    if (a.conditional && !route && !a.direct && !a.positiveFamily) score *= 0.8;
    if (
      hasTrait(cue(c.id), S.cannotNormal) &&
      a.graveSources < 2 &&
      !a.family &&
      !a.positiveFamily &&
      !route
    )
      score *= 0.55;
    if (a.discardProvider && hasTrait(cue(c.id), S.reliableDiscard)) score += 2.5;
    if (a.discardProvider && hasTrait(cue(c.id), S.constrainedDiscard)) score *= 0.52;
    if (a.discardCost && !a.discardEffect && !a.graveSetup && !route && !a.direct) score *= 0.75;
    if (rogue && !route && !a.direct && !a.positiveFamily && !a.resourceFit && !a.discardEffect) {
      if (generic.has(c.id)) score *= 0.25;
      else if (corpus.length > 0 && globalHits > corpus.length * 0.4) score *= 0.6;
    }
    if (!Number.isFinite(score) || score <= 0) continue;
    const reasons: string[] = [];
    if (route) reasons.push('rankup');
    if (a.direct) reasons.push('direct');
    if (a.positiveFamily) reasons.push('engine-support');
    if (a.family) reasons.push('family');
    if (a.resourceFit) reasons.push('resource-fit');
    if (a.discardEffect) reasons.push('discard-effect');
    if (a.graveSetup) reasons.push('grave-setup');
    if (a.dependencyMissing) reasons.push('dependency-missing');
    if (a.discardCost) reasons.push('discard-cost');
    if (a.conditional || !real) reasons.push('conditional');
    if (recurrent) reasons.push('cohort');
    if (sameLevel) reasons.push('level');
    if (ownedCopy) reasons.push('copy');
    out.push({
      card: c,
      score,
      cohortHits: h,
      cohortSize: neighbors.length,
      globalHits,
      reasons,
      roles: pr?.roles ?? [],
    });
  }
  return out
    .sort((a, b) => b.score - a.score || a.card.id - b.card.id)
    .slice(0, Math.max(1, Math.min(200, limit)));
}
