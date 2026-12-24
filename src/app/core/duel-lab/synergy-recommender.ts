import type { LabDeck, LabCard, ReferenceDeck, Candidate } from './deck.models';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import { bag, quantityByName } from './deck-rules';
import { rankUpRoutes } from './rank-up';
function families(c: LabCard) {
  return new Set((c.setcodes ?? []).map((x) => x & 0xfff));
}
const triggersFor: Record<string, string> = {
  mill: 'sent_to_grave',
  destroy_card: 'on_card_destroyed',
  special_summon: 'on_special_summon',
};
function mechanical(a?: SemanticCardProfile, b?: SemanticCardProfile) {
  return (
    !!a &&
    !!b &&
    (a.outcomes.some((x) => b.triggers.includes(triggersFor[x] as never)) ||
      b.outcomes.some((x) => a.triggers.includes(triggersFor[x] as never)))
  );
}
const generic = new Set([
  5318639, 14087893, 97268402, 23434538, 24508238, 94192409, 53582587, 18144507, 14558127, 12580477,
]);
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
  const context = [...new Set(anchor ? [anchor, ...d.main] : d.main)].filter((id) =>
    catalog.has(id),
  );
  if (!context.length) return [];
  const global = new Map<number, number>();
  const refs = corpus.map((ref) => ({ ref, ids: new Set([...ref.main, ...ref.extra]) }));
  for (const r of refs) for (const id of r.ids) global.set(id, (global.get(id) ?? 0) + 1);
  // Weight rare engine cards more than ubiquitous staples.
  const neighbors = refs
    .map((x) => ({
      ...x,
      score: context.reduce(
        (sum, id) =>
          sum +
          (x.ids.has(id)
            ? (id === anchor ? 5 : 1) *
              (1 + Math.log((corpus.length + 1) / (1 + (global.get(id) ?? 0))))
            : 0),
        0,
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.ref.id.localeCompare(b.ref.id))
    .slice(0, 40);
  const support = new Map<number, number>();
  for (const x of neighbors) for (const id of x.ids) support.set(id, (support.get(id) ?? 0) + 1);
  const sources = context.map((id) => catalog.get(id)!);
  const focus = anchor ? catalog.get(anchor) : null;
  const focusIds = focus ? [focus.id] : context.slice(0, 15);
  const activeProfiles = focusIds.map((id) => profiles.get(id));
  const routeList = rankUpRoutes(focus ?? undefined, catalog);
  const explicit = new Set(routeList.flatMap((r) => [r.spell.id, ...r.targets.map((c) => c.id)]));
  const chaosFocus = !!focus && /^Number C\d+:|^CXyz\b/i.test(focus.name);
  const sf = new Set(sources.flatMap((c) => [...families(c)]));
  const sa = new Set(sources.map((c) => c.archetype).filter(Boolean));
  const out: Candidate[] = [];
  for (const c of catalog.values()) {
    if ((section === 'extra') !== !!c.isExtraDeck || quantityByName(d, catalog, c) >= c.max)
      continue;
    const pr = profiles.get(c.id),
      h = support.get(c.id) ?? 0,
      globalHits = global.get(c.id) ?? 0;
    const direct = focusIds.some(
      (id, i) =>
        activeProfiles[i]?.mentionsCardIds.includes(c.id) || pr?.mentionsCardIds.includes(id),
    );
    const route = explicit.has(c.id);
    const family =
      !chaosFocus &&
      ((!!c.archetype && sa.has(c.archetype)) || [...families(c)].some((x) => sf.has(x)));
    const interaction = activeProfiles.some((a) => mechanical(a, pr));
    const sameLevel =
      !!focus &&
      focus.level != null &&
      c.level === focus.level &&
      c.race === focus.race &&
      section === 'main';
    const recurrent = h >= 2;
    if (!route && !direct && !family && !interaction && !sameLevel && !recurrent) continue;
    const lift = (h + 0.5) / (neighbors.length + 1) / ((globalHits + 0.5) / (corpus.length + 1));
    let score =
      (route ? 20 : 0) +
      (direct ? 5 : 0) +
      (family ? 2 : 0) +
      (interaction ? 1.2 : 0) +
      (sameLevel ? 0.7 : 0) +
      (recurrent ? Math.log1p(h) * Math.min(3, Math.max(0.4, lift)) : 0);
    if (rogue && generic.has(c.id) && !direct && !family) score *= 0.25;
    if (rogue && globalHits > corpus.length * 0.4 && !direct && !family) score *= 0.6;
    if (c.id === anchor || owned.has(c.id)) score += 0.35;
    const reasons: string[] = [];
    if (route) reasons.push('rankup');
    if (direct) reasons.push('direct');
    if (family) reasons.push('family');
    if (recurrent) reasons.push('cohort');
    if (interaction) reasons.push('mechanic');
    if (sameLevel) reasons.push('level');
    if (owned.has(c.id)) reasons.push('copy');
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
