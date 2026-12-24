import type { LabCard, LabDeck } from './deck.models';
import type { SeedBlueprint } from './rank-up';
import { bag, deckErrors, editDeck, EMPTY_DECK } from './deck-rules';
import { sampleOpening } from './opening-sampler';
import { nativeRecipe, matchFusion, matchSynchro, nativeRecipeLabel } from './native-recipes';
const POLY = 24094653,
  KING = 79109599,
  SAGE = 26902560,
  ECALL = 213326,
  ROTA = 32807846,
  BOND = 37630732;
const TELE = 67723438,
  INSTANT = 1845204,
  PHOTON = 65367484,
  GOBLIN = 25259669,
  TIN = 18063928;
const SYN_TUNERS = [21454943, 59575539, 52430902, 99070951, 19139516];
const SYN_NORMAL = [...SYN_TUNERS, GOBLIN, TIN, 98358303, 36643046, 10028593];
const SYN_EXTRA = [
  33198837, 2956282, 26593852, 88033975, 15028680, 97204936, 73580471, 44508094, 76774528, 80321197,
  23693634, 70902743, 70780151, 54541900, 1641882,
];
const HERO_EXTRA = [40854197, 22061412, 33574806, 3642509, 35809262];
const CYBER_TWIN = 74157028,
  WINGMAN = 35809262;
const HERO_GOALS = new Set(HERO_EXTRA);
const HERO_PACK: [number, number][] = [
  [37195861, 3],
  [79979666, 3],
  [69884162, 3],
  [98266377, 2],
  [89312388, 2],
  [KING, 3],
  [ECALL, 3],
  [POLY, 3],
  [45906428, 3],
  [18511384, 2],
  [SAGE, 2],
  [8949584, 2],
  [ROTA, 1],
  [14087893, 1],
  [53129443, 1],
  [97077563, 3],
  [54447022, 3],
];
const CYBER_PACK: [number, number][] = [
  [70095154, 3],
  [23893227, 3],
  [59281922, 3],
  [5373478, 3],
  [KING, 3],
  [POLY, 3],
  [BOND, 3],
  [SAGE, 3],
  [18511384, 2],
  [86686671, 3],
  [33093439, 2],
  [12670770, 2],
  [14087893, 1],
  [53129443, 1],
  [97077563, 2],
  [54447022, 3],
];
const SYN_PACK: [number, number][] = [
  [21454943, 3],
  [59575539, 2],
  [52430902, 2],
  [19139516, 3],
  [GOBLIN, 3],
  [TIN, 3],
  [98358303, 3],
  [36643046, 2],
  [10028593, 2],
  [PHOTON, 3],
  [TELE, 3],
  [INSTANT, 3],
  [ROTA, 1],
  [14087893, 1],
  [53129443, 1],
  [97077563, 2],
  [54447022, 3],
];
function fusionSupported(goal: LabCard | undefined) {
  return (
    !!goal &&
    (HERO_GOALS.has(goal.id) || goal.id === CYBER_TWIN) &&
    nativeRecipe(goal)?.kind === 'fusion'
  );
}
function synchroSupported(goal: LabCard | undefined) {
  const r = nativeRecipe(goal);
  if (
    !goal ||
    r?.kind !== 'synchro' ||
    !goal.level ||
    goal.level < 5 ||
    goal.level > 8 ||
    r.min !== 1
  )
    return false;
  return (
    (r.tuner.key === 'any' && r.nonTuner.key === 'any') ||
    ([33198837, 2956282].includes(goal.id) &&
      r.tuner.value === 'EARTH' &&
      r.nonTuner.value === 'EARTH')
  );
}
function supported(goal: LabCard | undefined) {
  return fusionSupported(goal) || synchroSupported(goal);
}
export function nativeMarkers(d: LabDeck): number[] {
  const ids =
    d.main.includes(TELE) && d.main.includes(GOBLIN)
      ? [TELE, INSTANT, GOBLIN, TIN, PHOTON]
      : d.main.includes(POLY)
        ? [POLY, KING, SAGE, ECALL, BOND]
        : [];
  return ids.filter((id) => d.main.includes(id));
}
export function nativeBlueprint(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
): SeedBlueprint | null {
  if (!supported(goal)) return null;
  const r = nativeRecipe(goal)!,
    d = EMPTY_DECK();
  const pack =
    r.kind === 'synchro'
      ? SYN_PACK
      : goal.id === CYBER_TWIN
        ? CYBER_PACK
        : goal.id === WINGMAN
          ? HERO_PACK.map(
              ([id, n]) =>
                [id === 37195861 ? 21844576 : id === 69884162 ? 58932615 : id, n] as [
                  number,
                  number,
                ],
            )
          : HERO_PACK;
  for (const [id, n] of pack)
    for (let i = 0; i < n; i++) {
      const next = editDeck(d, 'main', id, null, catalog);
      if (!next) return null;
      d.main = next.main;
    }
  const extras =
    r.kind === 'synchro'
      ? SYN_EXTRA
      : goal.id === CYBER_TWIN
        ? [
            74157028, 74157028, 1546123, 64599569, 79229522, 58069384, 58069384, 73964868, 31386180,
            94119480, 38273745, 34086406, 11398059,
          ]
        : [...HERO_EXTRA, 40854197, 22061412, 33574806, 38273745, 34086406, 11398059];
  for (const id of [goal.id, ...extras.filter((id) => id !== goal.id)].slice(0, 15)) {
    const next = editDeck(d, 'extra', id, null, catalog);
    if (next) d.extra = next.extra;
  }
  if (deckErrors(d, catalog).length) return null;
  if (r.kind === 'synchro' && !d.extra.includes(54541900)) return null;
  const notes =
    r.kind === 'synchro'
      ? [
          'Emergency Teleport accede a Tuner Psychic; Goblindbergh/Tin Goldfish estendono, Instant Fusion offre materiale Lv3/4. Una sola Normal Summon.',
          'Somma dei livelli e restrizioni Tuner/non-Tuner verificate su copie distinte; non vengono simulate variazioni di livello o interruzioni.',
          'Soul Charge e Call of the Haunted per ripartire; prova i duelli CPU reali.',
        ]
      : [
          'Polymerization usa materiali distinti dalla mano/campo. King of the Swamp e Fusion Sage cercano la Magia, consumandosi; E - Emergency Call cerca HERO.',
          goal.id === CYBER_TWIN
            ? 'Cyber Dragon Core/Drei/Zwei possono prendere il nome sul campo; Cyber Repair Plant, Network e Nova per il recupero. Power Bond è una seconda via.'
            : 'Miracle Fusion e Fusion Recovery sono opzioni di recupero HERO. Le linee di recupero non sono incluse nel calcolo T1.',
          'Non assumiamo sostituti Fusione, materiali dal Deck o copie virtuali. Prototipo, non lista competitiva certificata.',
        ];
  const englishNotes =
    r.kind === 'synchro'
      ? [
          'Emergency Teleport accesses Psychic Tuners; Goblindbergh/Tin Goldfish extend, Instant Fusion offers Level 3/4 bodies. One Normal Summon.',
          'Printed level sum and Tuner/non-Tuner restrictions checked on distinct copies; level changes and interruptions are not modeled.',
          'Soul Charge and Call of the Haunted support recovery; test real CPU duels.',
        ]
      : [
          'Polymerization uses distinct materials from hand/field. King of the Swamp and Fusion Sage search the Spell, consuming themselves; E - Emergency Call searches HERO.',
          goal.id === CYBER_TWIN
            ? 'Cyber Dragon Core/Drei/Zwei can acquire the name on field; Cyber Repair Plant, Network and Nova support recovery. Power Bond supplies a second route.'
            : 'Miracle Fusion and Fusion Recovery are HERO recovery options. Recovery is outside the T1 model.',
          'No inferred Fusion substitutes, Deck materials or virtual copies. Prototype, not a certified competitive list.',
        ];
  return {
    deck: d,
    route: null,
    bridge: goal,
    materials: r.kind === 'fusion' ? r.slots.length : r.min + 1,
    notes,
    englishNotes,
  };
}
function removeOne(h: readonly number[], id: number) {
  const a = [...h],
    i = a.indexOf(id);
  if (i < 0) return null;
  a.splice(i, 1);
  return a;
}
function remaining(d: LabDeck, h: readonly number[]) {
  const b = bag(d.main);
  for (const id of h) {
    const n = b.get(id) ?? 0;
    if (!n) return null;
    b.set(id, n - 1);
  }
  return b;
}
const cards = (ids: readonly number[], c: ReadonlyMap<number, LabCard>) =>
  ids.flatMap((id) => (c.get(id) ? [c.get(id)!] : []));
export function nativeHandAccess(
  h: readonly number[],
  d: LabDeck,
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
): boolean | null {
  if (!goal || !d.extra.includes(goal.id) || !supported(goal)) return null;
  const remain = remaining(d, h);
  if (!remain) return false;
  const r = nativeRecipe(goal)!;
  if (r.kind === 'fusion') {
    const slots = r.slots,
      isHero = (id: number) => !!catalog.get(id)?.name.startsWith('Elemental HERO '),
      warrior = (id: number) =>
        catalog.get(id)?.race === 'Warrior' && (catalog.get(id)?.level ?? 99) <= 4;
    function search(hand: readonly number[], deck: Map<number, number>, depth: number): boolean {
      for (const spell of [POLY, ...(goal!.id === CYBER_TWIN ? [BOND] : [])]) {
        const rest = removeOne(hand, spell);
        if (!rest) continue;
        const pool = cards(rest, catalog);
        if (matchFusion(slots, pool)) return true;
        // Exactly one Normal Summon may provide a Cyber Dragon name on field. Zwei can reveal the still-in-hand Fusion Spell before activation.
        if (goal!.id === CYBER_TWIN)
          for (let i = 0; i < pool.length; i++)
            if ([23893227, 59281922, 5373478].includes(pool[i].id)) {
              const actual = [...pool];
              actual[i] = { ...actual[i], id: 70095154 };
              if (matchFusion(slots, actual)) return true;
            }
      }
      if (depth === 0) return false;
      for (const spell of [KING, SAGE, ECALL, ROTA]) {
        const rest = removeOne(hand, spell);
        if (!rest) continue;
        const targets =
          spell === KING || spell === SAGE
            ? [POLY]
            : [...deck.keys()].filter((id) => (spell === ECALL ? isHero(id) : warrior(id)));
        for (const target of targets) {
          const available = deck.get(target) ?? 0;
          if (!available) continue;
          const after = new Map(deck);
          after.set(target, available - 1);
          if (search([...rest, target], after, depth - 1)) return true;
        }
      }
      return false;
    }
    return search(h, remain, 2);
  }
  // Empty own field, one Normal Summon, no opposing interaction. One E-Tele and one Instant Fusion.
  const check = (field: number[]) =>
    field.length <= 5 && !!matchSynchro(r, goal.level!, cards(field, catalog));
  const normal = (id: number) => SYN_NORMAL.includes(id);
  for (const p of h.includes(PHOTON) ? [false, true] : [false]) {
    const first = p ? removeOne(h, PHOTON)! : [...h],
      base = p ? [PHOTON] : [];
    const options: { hand: number[]; field: number[] }[] = [{ hand: first, field: base }];
    for (const id of new Set(first.filter(normal))) {
      const rest = removeOne(first, id)!;
      const field = [...base, id];
      options.push({ hand: rest, field });
      if (id === GOBLIN || id === TIN)
        for (const chosen of new Set(
          rest.filter((x) => normal(x) && (id !== TIN || catalog.get(x)?.level === 4)),
        ))
          options.push({ hand: removeOne(rest, chosen)!, field: [...field, chosen] });
    }
    for (const opt of options) {
      const stages = [opt];
      const tele = removeOne(opt.hand, TELE);
      if (tele)
        for (const id of [21454943, 59575539, 52430902, 99070951]) {
          if (tele.includes(id))
            stages.push({ hand: removeOne(tele, id)!, field: [...opt.field, id] });
          if ((remain.get(id) ?? 0) > 0) stages.push({ hand: tele, field: [...opt.field, id] });
        }
      for (const st of stages) {
        if (check(st.field)) return true;
        if (st.hand.includes(INSTANT))
          for (const id of [54541900, 1641882])
            if (d.extra.includes(id) && check([...st.field, id])) return true;
      }
    }
  }
  return false;
}
export function nativeGoalAccess(
  d: LabDeck,
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
  seed: number,
  trials: number,
  n: number,
  draw?: (i: number, count: number) => number[],
): number | null {
  if (!goal || !supported(goal) || !d.extra.includes(goal.id) || d.main.length < n || trials < 1)
    return null;
  const recipe = nativeRecipe(goal)!;
  // No modeled engine/materials in this deck is unknown, not a measured zero.
  if (recipe.kind === 'synchro' && !d.main.some((id) => SYN_TUNERS.includes(id))) return null;
  if (
    recipe.kind === 'fusion' &&
    !d.main.some((id) => id === POLY || (goal.id === CYBER_TWIN && id === BOND))
  )
    return null;
  const cache = new Map<string, boolean>();
  let hits = 0;
  for (let i = 0; i < trials; i++) {
    const h = draw ? draw(i, n) : sampleOpening(d.main, seed, i, n),
      key = [...h].sort((a, b) => a - b).join(',');
    let hit = cache.get(key);
    if (hit === undefined) {
      hit = nativeHandAccess(h, d, goal, catalog) === true;
      cache.set(key, hit);
    }
    if (hit) hits++;
  }
  return hits / trials;
}
export function nativeRouteLabel(
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
  english = false,
) {
  return nativeRecipeLabel(goal, catalog, english);
}
