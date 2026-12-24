/** Reconcile the gate's historical BabelCDB setcodes with the exact-ID verified native metadata snapshot.
 * MDPro4 > Rogue Duelist > All-in-One is selected by the native metadata builder, never a union.
 * A known empty verified array is authoritative. When no verified numeric record exists, retain
 * the legacy setcodes as the existing independent Babel evidence, not as verified native metadata.
 */
export interface SourceCardIdentity {
  id: number;
  name: string;
  setcodes: number[];
}
interface Evidence {
  version: number;
  entries: Record<string, readonly unknown[]>;
}
interface Identity {
  roster: Record<string, { name: string }>;
}
export function reconcileVerifiedSetcodes<T extends SourceCardIdentity>(
  cards: readonly T[],
  source: Evidence,
  identity: Identity,
): { cards: T[]; verified: number; changed: number; retained: number } {
  if (source.version !== 1) throw Error('Unsupported native metadata snapshot');
  let changed = 0,
    verified = 0,
    retained = 0;
  const result = cards.map((card) => {
    const entry = source.entries[card.id];
    const facts = entry?.[2];
    const codes = Array.isArray(facts) ? facts[11] : null;
    if (
      identity.roster[card.id]?.name !== card.name ||
      !Array.isArray(codes) ||
      !codes.every((c) => Number.isInteger(c) && c > 0 && c <= 65535)
    ) {
      retained++;
      return card;
    }
    verified++;
    const sorted = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);
    if (JSON.stringify(sorted(card.setcodes)) === JSON.stringify(sorted(codes))) return card;
    changed++;
    return { ...card, setcodes: [...new Set<number>(codes)] };
  });
  return { cards: result, verified, changed, retained };
}
