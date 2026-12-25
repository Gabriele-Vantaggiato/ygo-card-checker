import type { LabDeck, LabCard, HandRecord, HandReport } from './deck.models';
import { bag } from './deck-rules';
// Common-random-number sampling: each shared physical copy keeps its random priority
// between variants, even when a card is added or removed. Seeded and order independent.
function mix(v: number) {
  v ^= v >>> 16;
  v = Math.imul(v, 0x7feb352d);
  v ^= v >>> 15;
  v = Math.imul(v, 0x846ca68b);
  return (v ^ (v >>> 16)) >>> 0;
}
function prioritizedCopies(main: readonly number[], seed: number, trial: number) {
  const copies = new Map<number, number>(),
    t = mix((seed ^ Math.imul(trial + 1, 0x9e3779b9)) >>> 0);
  return main
    .map((id) => {
      const ordinal = copies.get(id) ?? 0;
      copies.set(id, ordinal + 1);
      return { id, ordinal, rank: mix(t ^ mix(id) ^ Math.imul(ordinal + 1, 0x85ebca6b)) };
    })
    .sort((a, b) => a.rank - b.rank || a.id - b.id || a.ordinal - b.ordinal);
}
export function sampleOpening(
  main: readonly number[],
  seed: number,
  trial: number,
  n = 6,
): number[] {
  return prioritizedCopies(main, seed, trial)
    .slice(0, n)
    .map((x) => x.id);
}
/** Same physical slot is replaced. Equivalent inert cards cannot appear to improve by random resampling. */
export function pairedSwapOpening(
  main: readonly number[],
  seed: number,
  trial: number,
  n: number,
  cut: number,
  add: number,
): number[] {
  const ordinal = main.filter((id) => id === cut).length - 1;
  return prioritizedCopies(main, seed, trial)
    .slice(0, n)
    .map((x) => (x.id === cut && x.ordinal === ordinal ? add : x.id));
}

export function atLeastOne(N: number, K: number, n: number): number | null {
  if (
    !Number.isInteger(N) ||
    !Number.isInteger(K) ||
    !Number.isInteger(n) ||
    N < n ||
    K > N ||
    K < 0 ||
    n < 1
  )
    return null;
  let p = 1;
  for (let i = 0; i < n; i++) {
    p *= Math.max(0, N - K - i) / (N - i);
  }
  return 1 - p;
}
const I = {
  math: 41386308,
  angler: 88686573,
  mom: 22567609,
  musa: 57844634,
  obe: 72537897,
  sand: 39972129,
  nat: 33198837,
};
const isEligible = (c?: LabCard) =>
  !!c &&
  c.race === 'Beast' &&
  !!c.level &&
  c.level <= 2 &&
  !/Normal (Monster|Tuner)/i.test(c.type) &&
  /Effect|Tuner|Flip|Gemini|Union|Spirit|Toon/i.test(c.type) &&
  !c.isExtraDeck;
const isTuner = (c: LabCard) => /Tuner/i.test(c.type);
export function evaluateHands(
  d: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  markers: ReadonlySet<number>,
  pair: readonly number[],
  seed: number,
  trials: number,
  n = 6,
): HandReport | null {
  if (
    d.main.length < n ||
    d.main.length > 60 ||
    n < 1 ||
    n > 6 ||
    !Number.isInteger(trials) ||
    trials < 1 ||
    trials > 5000
  )
    return null;
  const pool = bag(d.main),
    markedCopies = d.main.filter((x) => markers.has(x)).length;
  const mathEnabled =
    d.main.includes(I.math) && d.main.includes(I.angler) && d.extra.includes(I.sand);
  const obeEnabled = d.main.includes(I.obe);
  const natEnabled = obeEnabled && d.extra.includes(I.nat);
  let op = 0,
    pairs = 0,
    math = 0,
    obe = 0,
    nat = 0;
  const examples: HandRecord[] = [],
    withoutMarker: HandRecord[] = [];
  const observations = new Map<
    number,
    { id: number; seen: number; noMarker: number; duplicates: number }
  >();
  const two = pair.length === 2 && pair[0] !== pair[1];
  for (let trial = 0; trial < trials; trial++) {
    const cards = sampleOpening(d.main, seed, trial, n),
      opened = bag(cards);
    const left = (id: number) => (pool.get(id) ?? 0) - (opened.get(id) ?? 0);
    const opener = cards.some((x) => markers.has(x));
    const both = two && pair.every((x) => opened.has(x));
    const mathLine =
      mathEnabled && opened.has(I.math) && left(I.angler) > 0 && left(I.mom) + left(I.musa) >= 2;
    const eligible =
      obeEnabled && opened.has(I.obe)
        ? [...pool.keys()].filter((id) => left(id) > 0 && isEligible(catalog.get(id)))
        : [];
    const obedience = eligible.length >= 3;
    const naturia =
      natEnabled &&
      obedience &&
      eligible.some((id) => {
        const c = catalog.get(id)!;
        return c.attribute === 'EARTH' && c.level === 1 && isTuner(c);
      }) &&
      eligible.filter((id) => {
        const c = catalog.get(id)!;
        return c.attribute === 'EARTH' && c.level === 2 && !isTuner(c);
      }).length >= 2;
    for (const [id, count] of opened) {
      const x = observations.get(id) ?? { id, seen: 0, noMarker: 0, duplicates: 0 };
      x.seen++;
      if (markers.size && !opener) x.noMarker++;
      if (count > 1) x.duplicates++;
      observations.set(id, x);
    }
    if (opener) op++;
    if (both) pairs++;
    if (mathLine) math++;
    if (obedience) obe++;
    if (naturia) nat++;
    const record = { cards, opener, pair: both, math: mathLine, obedience, naturia };
    if (examples.length < 3 && (mathLine || obedience || both || opener)) examples.push(record);
    if (withoutMarker.length < 3 && markers.size && !opener) withoutMarker.push(record);
  }
  return {
    trials,
    seed,
    size: d.main.length,
    handSize: n,
    markedCopies,
    openerRate: markers.size ? op / trials : null,
    exactOpener: markers.size ? atLeastOne(d.main.length, markedCopies, n) : null,
    pairRate: two ? pairs / trials : null,
    mathRate: mathEnabled ? math / trials : null,
    obedienceRate: obeEnabled ? obe / trials : null,
    naturiaRate: natEnabled ? nat / trials : null,
    cardObservations: [...observations.values()].sort((a, b) => a.id - b.id),
    examples,
    withoutMarker,
  };
}
