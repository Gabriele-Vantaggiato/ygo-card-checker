export type DuelOutcome = { seed: number; testedSeat: number; result: string };
export function pairedWinDelta(
  a: readonly DuelOutcome[],
  b: readonly DuelOutcome[],
): { count: number; baseRate: number | null; variantRate: number | null; delta: number | null } {
  const valid = (r: DuelOutcome) => ['win', 'loss', 'draw'].includes(r.result),
    key = (r: DuelOutcome) => r.seed + ':' + r.testedSeat;
  const map = new Map(a.filter(valid).map((r) => [key(r), r]));
  let n = 0,
    base = 0,
    draft = 0;
  for (const r of b) {
    const x = map.get(key(r));
    if (!valid(r) || !x) continue;
    map.delete(key(r));
    n++;
    if (x.result === 'win') base++;
    if (r.result === 'win') draft++;
  }
  return {
    count: n,
    baseRate: n ? base / n : null,
    variantRate: n ? draft / n : null,
    delta: n ? (draft - base) / n : null,
  };
}
