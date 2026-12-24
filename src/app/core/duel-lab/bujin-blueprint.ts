import {
  EMPTY_DECK,
  editDeck,
  deckErrors,
  sampleOpening,
  bag,
  type LabCard,
  type LabDeck,
} from './deck-engine';
export const BUJIN_YAMATO = 32339440;
export const BUJIN_MARKERS = [32339440, 57103969];
const MAIN: readonly [number, number][] = [
  [32339440, 3],
  [9418365, 2],
  [23979249, 2],
  [53678698, 1],
  [68601507, 3],
  [59251766, 2],
  [5818294, 2],
  [69723159, 1],
  [88940154, 1],
  [56574543, 1],
  [37742478, 1],
  [91349449, 1],
  [57103969, 3],
  [98645731, 3],
  [73906480, 2],
  [48976825, 1],
  [9622164, 1],
  [2362787, 1],
  [81439173, 1],
  [10719350, 1],
  [27243130, 1],
  [30338466, 2],
  [78474168, 2],
  [84749824, 1],
  [59616123, 1],
];
const EXTRA: readonly [number, number][] = [
  [75840616, 2],
  [1855932, 2],
  [73289035, 1],
  [68618157, 2],
  [26329679, 1],
  [61344030, 1],
  [95169481, 1],
  [48739166, 1],
  [21044178, 1],
  [12014404, 1],
  [96381979, 1],
  [94380860, 1],
];
export function bujinBlueprint(
  goal: LabCard | undefined,
  catalog: ReadonlyMap<number, LabCard>,
): LabDeck | null {
  if (goal?.id !== BUJIN_YAMATO) return null;
  let deck = EMPTY_DECK();
  for (const [section, cards] of [
    ['main', MAIN],
    ['extra', EXTRA],
  ] as const)
    for (const [id, count] of cards)
      for (let i = 0; i < count; i++) {
        const next = editDeck(deck, section, id, null, catalog);
        if (!next) return null;
        deck = next;
      }
  return deckErrors(deck, catalog).length ? null : deck;
}
export function bujinCompact(deck: LabDeck, catalog: ReadonlyMap<number, LabCard>): LabDeck | null {
  let variant = deck;
  // Reduce the two-deep banished-dependent spells, preserve the one late-game Lightray.
  for (const [cut, add] of [
    [2362787, 53678698],
    [9622164, 9418365],
    [30338466, 59251766],
  ]) {
    const next = editDeck(variant, 'main', add, cut, catalog);
    if (!next) return null;
    variant = next;
  }
  return deckErrors(variant, catalog).length ? null : variant;
}
export function bujinMetrics(
  deck: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  seed = 64,
  trials = 1500,
  n = 6,
) {
  if (
    !deck.main.includes(BUJIN_YAMATO) ||
    deckErrors(deck, catalog).length ||
    ![5, 6].includes(n) ||
    trials < 1 ||
    trials > 5000
  )
    return null;
  let direct = 0,
    duality = 0,
    setup = 0,
    dead = 0;
  for (let i = 0; i < trials; i++) {
    const sampled = sampleOpening(deck.main, seed, i, n + 3),
      hand = sampled.slice(0, n),
      count = bag(hand);
    const marker = BUJIN_MARKERS.some((id) => count.has(id));
    if (marker) direct++;
    else if (
      count.has(98645731) &&
      sampled.slice(n, n + 3).some((id) => BUJIN_MARKERS.includes(id))
    )
      duality++;
    if (count.has(81439173) && count.has(9418365) && count.has(23979249)) setup++;
    if ([91349449, 9622164, 2362787, 48976825].some((id) => count.has(id))) dead++;
  }
  return {
    trials,
    direct: direct / trials,
    withDuality: (direct + duality) / trials,
    foolishHirumeArasuda: setup / trials,
    banishDependent: dead / trials,
  };
}
