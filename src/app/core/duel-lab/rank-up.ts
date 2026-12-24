import type { LabDeck, LabCard } from './deck.models';
import { bag, EMPTY_DECK, editDeck, deckErrors } from './deck-rules';
import { sampleOpening } from './opening-sampler';
import { summonRequirement, requirementLabel } from './summon-requirements';
import { nativeGoalAccess } from './native-planner';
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
// Restrict prototypes to Lua-indexed generic Rank 4 procedures. Unknown or
// typed bridges must not masquerade as two generic materials.
function genericRank4(c: LabCard): boolean {
  const req = summonRequirement(c);
  return (
    c.level === 4 &&
    !!req?.exact &&
    req.level === 4 &&
    req.count <= 3 &&
    !req.race &&
    !req.attribute
  );
}
function materialCount(c: LabCard): number {
  const req = summonRequirement(c);
  return req?.exact ? req.count : Infinity;
}
export type SeedBlueprint = {
  deck: LabDeck;
  route: RankRoute | null;
  bridge: LabCard;
  materials: number;
  notes: string[];
  englishNotes: string[];
};
// One explicit, reusable rank-4 prototype. Do not silently fill unrelated seeds.
export function rank4Blueprint(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
): SeedBlueprint | null {
  const routes = rankUpRoutes(goal, catalog),
    route = routes.find((r) => r.key === 'astral' && r.targets.some(genericRank4));
  if (!route) return null;
  const bridge = route.targets
    .filter(genericRank4)
    .sort(
      (a, b) =>
        materialCount(a) - materialCount(b) ||
        Number(b.id === 90726340) - Number(a.id === 90726340) ||
        a.id - b.id,
    )[0];
  if (!bridge) return null;
  const materials = materialCount(bridge);
  const arg = routes.find((r) => r.key === 'argent'),
    d = EMPTY_DECK();
  // Three-material bridges benefit from independently playable extenders.
  const pack =
    materials === 3
      ? PACK4.map(
          ([id, n]) =>
            [id, id === 89882100 ? 0 : id === 94656263 ? 3 : id === 97077563 ? 0 : n] as const,
        ).concat([[7409792, 3]])
      : PACK4;
  for (const [id, count] of pack) {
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
    materials,
    notes: [
      requirementLabel(summonRequirement(bridge)) +
        ': Photon Thrasher, Tin Goldfish, Goblindbergh, Kagetokage' +
        (materials === 3 ? ' e Dynatherium.' : '.'),
      'Armageddon / Lavalval Chain alimentano Zephyros e Revival Golem; Soul Charge e Call supportano il recupero.',
      'Astral Force porta ' +
        bridge.name +
        ' a ' +
        goal.name +
        '. Star Drawing e Instant Fusion aprono anche il rango 5, se Argent è disponibile.',
      'Prototipo deterministico, non lista ottimizzata: confronta e simula.',
    ],
    englishNotes: [
      requirementLabel(summonRequirement(bridge), true) +
        ': Photon Thrasher, Tin Goldfish, Goblindbergh, Kagetokage' +
        (materials === 3 ? ' and Dynatherium.' : '.'),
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
/** Direct generic Rank 4 route, without wasting the deck on Rank-Up spells. */
export function directRank4Blueprint(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
): SeedBlueprint | null {
  if (!goal.isExtraDeck || !genericRank4(goal)) return null;
  const d = EMPTY_DECK(),
    materials = materialCount(goal);
  for (const [id, count] of PACK4) {
    const actual = id === RUM.astral ? 7409792 : id === RUM.argent ? 94656263 : id;
    for (let i = 0; i < count; i++) {
      const n = editDeck(d, 'main', actual, null, catalog);
      if (!n) return null;
      d.main = n.main;
    }
  }
  const options = [
    goal.id,
    goal.id,
    38273745,
    34086406,
    11398059,
    48739166,
    21044178,
    89112729,
    54541900,
    94119480,
    31386180,
    50449881,
    51735257,
    95169481,
    90726340,
    84417082,
    53244294,
  ].filter((id, i) => i < 2 || id !== goal.id);
  for (const id of options) {
    if (d.extra.length === 15) break;
    const n = editDeck(d, 'extra', id, null, catalog);
    if (n) d.extra = n.extra;
  }
  if (deckErrors(d, catalog).length) return null;
  return {
    deck: d,
    route: null,
    bridge: goal,
    materials,
    notes: [
      requirementLabel(summonRequirement(goal)) + ': evocazione Xyz diretta, senza Rank-Up.',
      'Photon Thrasher, Dynatherium, Kagetokage, Tin Goldfish e Goblindbergh forniscono corpi senza una seconda Normal Summon.',
      'Prototipo deterministico: verifica le mani e i duelli CPU prima di considerarlo competitivo.',
    ],
    englishNotes: [
      requirementLabel(summonRequirement(goal), true) + ': direct Xyz Summon, no Rank-Up.',
      'Photon Thrasher, Dynatherium, Kagetokage, Tin Goldfish and Goblindbergh provide bodies without a second Normal Summon.',
      'Deterministic prototype: validate openings and CPU duels before considering it competitive.',
    ],
  };
}
// Explicit conservative normal-summonable bodies. Do not treat all Level 4 cards
// as normal summonable (e.g. Wulf, Photon Thrasher, Chaos Dragons).
const R4_NORMAL_BODIES = new Set([
  25259669, 18063928, 423585, 28985331, 24610207, 13093792, 14785765, 87347365, 14536035, 7409792,
  13521194,
]);
const PHOTON = 65367484,
  DYNA = 7409792,
  KAGE = 94656263,
  INSTANT = 1845204,
  MONK = 423585;

function compatibleBridges(
  d: LabDeck,
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
) {
  if (!goal || !d.extra.includes(goal.id) || !d.main.includes(RUM.astral)) return [];
  return rankUpRoutes(goal, catalog)
    .filter((r) => r.key === 'astral')
    .flatMap((r) => r.targets)
    .filter((c) => c.level === 4 && d.extra.includes(c.id) && summonRequirement(c)?.exact);
}

// A small deterministic search of modeled T1 plays, consuming actual cards.
// Assume empty field, unused Normal Summon, no opponent interaction. Scores are
// lower-bound modeled paths, not a simulator or guarantee of legal success.
function modeledOpening(
  h: readonly number[],
  d: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  bridges: readonly LabCard[],
  needsAstral = true,
): boolean {
  if ((needsAstral && !h.includes(RUM.astral)) || bridges.length === 0) return false;
  const requirements = bridges.flatMap((c) => {
    const req = summonRequirement(c);
    return req?.exact ? [req] : [];
  });
  const normal = (id: number) => R4_NORMAL_BODIES.has(id) && catalog.get(id)?.level === 4;
  const remaining = bag(d.main);
  for (const id of h) remaining.set(id, (remaining.get(id) ?? 0) - 1);
  const instantTargets = [...new Set(d.extra)].filter((id) => id === 54541900); // verified Lv4 Instant Fusion target
  function match(field: number[]): boolean {
    return requirements.some(
      (req) =>
        field.filter((id) => {
          const c = catalog.get(id);
          return (
            c?.level === req.level &&
            (!req.race || c.race === req.race) &&
            (!req.attribute || c.attribute === req.attribute)
          );
        }).length >= req.count,
    );
  }
  // Canonical action order avoids combinatorial permutations. At most one Photon
  // on an empty field, one Normal Summon, one Dynatherium and Instant Fusion.
  const photonChoices = h.includes(PHOTON) ? [false, true] : [false];
  for (const photon of photonChoices) {
    const base = photon ? [PHOTON] : [];
    const hand = [...h];
    if (photon) hand.splice(hand.indexOf(PHOTON), 1);
    // Optionally Normal Summon (or no Normal). Goblin and Tin summon one
    // additional explicitly modeled monster from hand, preserving physical copies.
    const options: { hand: number[]; field: number[]; normal: boolean }[] = [
      { hand, field: base, normal: false },
    ];
    for (const id of new Set(hand.filter(normal))) {
      const rest = [...hand];
      rest.splice(rest.indexOf(id), 1);
      const field = [...base, id];
      options.push({ hand: rest, field, normal: true });
      if (id === 25259669 || id === 18063928)
        for (const target of new Set(rest.filter(normal))) {
          const after = [...rest];
          after.splice(after.indexOf(target), 1);
          options.push({ hand: after, field: [...field, target], normal: true });
        }
      if (id === MONK) {
        const cost = rest.find(
          (card) =>
            /Spell Card/i.test(catalog.get(card)?.type ?? '') &&
            (card !== RUM.astral || rest.filter((x) => x === RUM.astral).length > 1),
        );
        if (cost !== undefined)
          for (const target of R4_NORMAL_BODIES) {
            if (!normal(target) || (remaining.get(target) ?? 0) <= 0) continue;
            const after = [...rest];
            after.splice(after.indexOf(cost), 1);
            options.push({ hand: after, field: [...field, target], normal: true });
          }
      }
    }
    for (const option of options) {
      // Only one Kagetokage trigger modeled, from original remaining hand;
      // Dynatherium may be summoned once per turn; one Instant Fusion.
      const fields = [option.field];
      if (option.normal && option.hand.includes(KAGE)) fields.push([...option.field, KAGE]);
      for (const f of [...fields]) if (option.hand.includes(DYNA)) fields.push([...f, DYNA]);
      for (const f of [...fields]) {
        if (match(f)) return true;
        if (option.hand.includes(INSTANT))
          for (const target of instantTargets) if (match([...f, target])) return true;
      }
    }
  }
  return false;
}
export function rank4AstralHandAccess(
  h: readonly number[],
  d: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  goal: LabCard | undefined = catalog.get(d.extra[0]),
): boolean {
  return modeledOpening(h, d, catalog, compatibleBridges(d, goal, catalog));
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
  const bridges = compatibleBridges(d, goal, catalog);
  if (!bridges.length || d.main.length < n || trials < 1) return null;
  let hits = 0;
  const cache = new Map<string, boolean>();
  for (let i = 0; i < trials; i++) {
    const h = draw ? draw(i, n) : sampleOpening(d.main, seed, i, n);
    const key = [...h].sort((a, b) => a - b).join(',');
    let hit = cache.get(key);
    if (hit === undefined) {
      hit = modeledOpening(h, d, catalog, bridges);
      cache.set(key, hit);
    }
    if (hit) hits++;
  }
  return hits / trials;
}

// Shared objective access. Direct Level 4 material sets can be evaluated without
// a Rank-Up spell. Other native procedures are explicitly unavailable.
export function modeledGoalAccess(
  d: LabDeck,
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
  seed: number,
  trials: number,
  n: number,
  draw?: (i: number, count: number) => number[],
): number | null {
  const req = summonRequirement(goal);
  if (!goal || !d.extra.includes(goal.id) || d.main.length < n || trials < 1) return null;
  if (req?.exact && req.level === 4 && goal.level === 4) {
    let hits = 0;
    for (let i = 0; i < trials; i++)
      if (
        modeledOpening(
          draw ? draw(i, n) : sampleOpening(d.main, seed, i, n),
          d,
          catalog,
          [goal],
          false,
        )
      )
        hits++;
    return hits / trials;
  }
  return (
    nativeGoalAccess(d, goal, catalog, seed, trials, n, draw) ??
    rank4AstralAccess(d, goal, catalog, seed, trials, n, draw)
  );
}
