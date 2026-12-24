import type { LabDeck, LabCard } from './deck.models';
import { bag, EMPTY_DECK, editDeck, deckErrors } from './deck-rules';
import { sampleOpening } from './opening-sampler';
// Rank-Up compatibility follows the installed YGORD/EDOPro script filters;
// only the original rule predicates are represented here, not card scripts.
export type RankRoute = {
  key: string;
  spell: LabCard;
  targets: LabCard[];
  description: string;
  english: string;
};
const RUM = {
  astral: 45950291,
  argent: 94220427,
  barian: 47660516,
  numeron: 48333324,
  limited: 92365601,
  quick: 33252803,
  seventh: 57734012,
};
export function rankUpRoutes(
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
): RankRoute[] {
  if (!goal || !/XYZ/i.test(goal.type) || !goal.level) return [];
  const xyz = [...catalog.values()].filter(
    (c) => c.id !== goal.id && /XYZ/i.test(c.type) && c.level,
  );
  const isC = /^Number C\d+:/i.test(goal.name),
    isCX = /^CXyz\b/i.test(goal.name);
  const routes: RankRoute[] = [];
  const add = (key: keyof typeof RUM, targets: LabCard[], description: string, english: string) => {
    const spell = catalog.get(RUM[key]);
    if (spell && targets.length)
      routes.push({
        key,
        spell,
        targets: targets.sort((a, b) => a.name.localeCompare(b.name)),
        description,
        english,
      });
  };
  add(
    'astral',
    xyz.filter(
      (c) => c.level === goal.level! - 2 && c.attribute === goal.attribute && c.race === goal.race,
    ),
    'Stesso Tipo e Attributo, rango +2; l’Xyz deve avere il rango più alto sul tuo campo.',
    'Same Type and Attribute, rank +2; target must have highest rank on your field.',
  );
  if (isC || isCX) {
    add(
      'argent',
      xyz.filter((c) => c.level === goal.level! - 1 && c.level! >= 5),
      'Xyz di rango almeno 5, rango +1; non richiede lo stesso Tipo.',
      'Rank 5 or higher Xyz, rank +1; Type need not match.',
    );
    add(
      'barian',
      xyz.filter((c) => c.level === goal.level! - 1 && c.race === goal.race),
      'Stesso Tipo, rango +1.',
      'Same Type, rank +1.',
    );
  }
  if (isC) {
    add(
      'numeron',
      xyz.filter((c) => c.level === goal.level! - 1 && c.race === goal.race),
      'Stesso Tipo, rango +1; effetto di negazione.',
      'Same Type, rank +1; negation effect.',
    );
    if (goal.level === 5)
      add(
        'limited',
        xyz.filter((c) => c.level === 4),
        'Solo Xyz rango 4 → Numero C rango 5.',
        'Rank 4 Xyz → Number C Rank 5 only.',
      );
    const n = goal.name.match(/^Number C(\d+):/i)?.[1];
    if (n) {
      const same = xyz.filter(
        (c) => c.name.startsWith('Number ' + n + ':') && c.level === goal.level! - 1,
      );
      add(
        'quick',
        same,
        'Solo il Numero specificamente corrispondente; rango +1.',
        'Only the corresponding Number; rank +1.',
      );
      if (Number(n) >= 101 && Number(n) <= 107)
        add(
          'seventh',
          same,
          'Richiede il Numero 101–107 corrispondente in Extra o GY e la pescata prevista.',
          'Requires the corresponding Number 101–107 in Extra/GY and the specified draw.',
        );
    }
  }
  return routes;
}
const PACK4: readonly [number, number][] = [
  [65367484, 3],
  [25259669, 3],
  [18063928, 3],
  [423585, 2],
  [94656263, 2],
  [28985331, 3],
  [24610207, 2],
  [13093792, 2],
  [14785765, 1],
  [87347365, 1],
  [45950291, 3],
  [94220427, 1],
  [32807846, 1],
  [81439173, 1],
  [1845204, 2],
  [54447022, 2],
  [89882100, 2],
  [14087893, 1],
  [53129443, 1],
  [97077563, 2],
  [78474168, 2],
];
const GENERIC_R4 = new Set([
  90726340, 38273745, 31437713, 69069911, 84417082, 53244294, 48739166, 21044178, 34086406,
  11398059, 95169481, 51735257,
]);
export type SeedBlueprint = {
  deck: LabDeck;
  route: RankRoute;
  bridge: LabCard;
  notes: string[];
  englishNotes: string[];
};
// One explicit, reusable rank-4 prototype. Do not silently fill unrelated seeds.
export function rank4Blueprint(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
): SeedBlueprint | null {
  const routes = rankUpRoutes(goal, catalog),
    route = routes.find(
      (r) => r.key === 'astral' && r.targets.some((c) => c.level === 4 && GENERIC_R4.has(c.id)),
    );
  if (!route) return null;
  const bridge =
    route.targets.find((c) => c.id === 90726340) || route.targets.find((c) => GENERIC_R4.has(c.id));
  if (!bridge) return null;
  const arg = routes.find((r) => r.key === 'argent'),
    d = EMPTY_DECK();
  for (const [id, count] of PACK4) {
    const actual = id === RUM.argent && !arg ? 89882100 : id;
    for (let i = 0; i < count; i++) {
      const next = editDeck(d, 'main', actual, null, catalog);
      if (!next) return null;
      d.main = next.main;
    }
  }
  const extra = [
    goal.id,
    bridge.id,
    bridge.id,
    ...[
      38273745, 34086406, 11398059, 48739166, 21044178, 89112729, 54541900, 94119480, 31386180,
      50449881, 51735257, 95169481,
    ].filter((id) => id !== goal.id && id !== bridge.id),
  ];
  for (const id of extra.slice(0, 15)) {
    const next = editDeck(d, 'extra', id, null, catalog);
    if (next) d.extra = next.extra;
  }
  if (deckErrors(d, catalog).length) return null;
  return {
    deck: d,
    route,
    bridge,
    notes: [
      'Photon Thrasher, Tin Goldfish, Goblindbergh e Kagetokage: due corpi Lv4 senza due Normal.',
      'Armageddon / Lavalval Chain alimentano Zephyros e Revival Golem; Soul Charge e Call supportano il recupero.',
      'Astral Force porta ' +
        bridge.name +
        ' a ' +
        goal.name +
        '. Star Drawing e Instant Fusion aprono anche il rango 5, se Argent è disponibile.',
      'Prototipo deterministico, non lista ottimizzata: confronta e simula.',
    ],
    englishNotes: [
      'Photon Thrasher, Tin Goldfish, Goblindbergh and Kagetokage: two Level 4 bodies without two Normal Summons.',
      'Armageddon / Lavalval Chain feed Zephyros and Revival Golem; Soul Charge and Call support recovery.',
      'Astral Force upgrades ' +
        bridge.name +
        ' into ' +
        goal.name +
        '. Star Drawing and Instant Fusion also open Rank 5 if Argent is available.',
      'Deterministic prototype, not an optimized deck: compare and simulate.',
    ],
  };
}
// Explicit conservative normal-summonable bodies used by the prototype and supported techs.
// Do not count every Level 4 monster: Wulf and the baby Chaos Dragons cannot be Normal Summoned.
const R4_NORMAL_BODIES = new Set([
  25259669, 18063928, 423585, 28985331, 24610207, 13093792, 14785765, 87347365, 14536035, 7409792,
  13521194,
]);
export function rank4AstralHandAccess(
  h: readonly number[],
  d: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
): boolean {
  const counts = bag(h);
  if (!counts.has(RUM.astral)) return false;
  const normal = h.filter((id) => R4_NORMAL_BODIES.has(id) && catalog.get(id)?.level === 4);
  return (
    (counts.has(65367484) && normal.length > 0) ||
    (counts.has(94656263) && normal.length > 0) ||
    (counts.has(7409792) && normal.some((id) => id !== 7409792)) ||
    [25259669, 18063928].some((id) => counts.has(id) && normal.some((x) => x !== id)) ||
    (counts.has(1845204) && normal.length > 0 && d.extra.includes(54541900))
  );
}
export function rank4AstralAccess(
  d: LabDeck,
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
  seed: number,
  trials: number,
  n: number,
  draw?: (i: number, count: number) => number[],
): number | null {
  if (
    !goal ||
    !d.extra.includes(goal.id) ||
    !rankUpRoutes(goal, catalog).some(
      (r) =>
        r.key === 'astral' &&
        r.targets.some((c) => c.level === 4 && GENERIC_R4.has(c.id) && d.extra.includes(c.id)),
    ) ||
    !d.main.includes(RUM.astral) ||
    d.main.length < n
  )
    return null;
  let hits = 0;
  for (let i = 0; i < trials; i++) {
    const h = draw ? draw(i, n) : sampleOpening(d.main, seed, i, n);
    if (rank4AstralHandAccess(h, d, catalog)) hits++;
  }
  return hits / trials;
}
