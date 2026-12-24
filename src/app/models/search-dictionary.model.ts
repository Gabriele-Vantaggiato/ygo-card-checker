import type { NativeMetadataIndex } from './native-metadata.model';
export interface SearchDictionary {
  version: 1;
  source: string;
  sets: Record<string, readonly [string | null, string | null]>;
  italian: Record<string, string>;
}
export interface SearchFacet {
  value: string;
  label: string;
  count: number;
  aliases?: string;
  playableCount?: number;
}
export interface SearchFacetEntry {
  id: number;
  archetype?: string | null;
  type: string;
  race?: string | null;
  attribute?: string | null;
}
/** EDOPro set membership: low 12 bits identify family; high nibble flags identify subfamily. */
export function isSetMember(codes: readonly number[], requested: number): boolean {
  return (
    Number.isInteger(requested) &&
    requested > 0 &&
    requested <= 65535 &&
    codes.some(
      (code) =>
        (code & 0xfff) === (requested & 0xfff) &&
        (code & 0xf000 & (requested & 0xf000)) === (requested & 0xf000),
    )
  );
}
export function setLabel(
  dict: SearchDictionary | null | undefined,
  code: number,
  lang: 'it' | 'en',
): string {
  const row = dict?.sets[String(code)];
  return (
    row?.[lang === 'it' ? 1 : 0] || row?.[0] || row?.[1] || '0x' + code.toString(16).toUpperCase()
  );
}
/** Retain the canonical English name alongside the original Italian label. */
export function displaySetLabel(
  dict: SearchDictionary | null | undefined,
  code: number,
  lang: 'it' | 'en',
): string {
  const en = setLabel(dict, code, 'en'),
    it = setLabel(dict, code, 'it');
  return lang === 'it' && en !== it ? en + ' / ' + it : en;
}
export function buildSearchFacets(
  entries: readonly SearchFacetEntry[],
  native: NativeMetadataIndex | null,
  dict: SearchDictionary | null,
  lang: 'it' | 'en',
  playable?: ReadonlySet<number>,
) {
  const group = (key: 'archetype' | 'type' | 'race' | 'attribute'): SearchFacet[] => {
    const counts = new Map<string, number>();
    const legal = new Map<string, number>();
    for (const e of entries) {
      const v = e[key];
      if (v) {
        counts.set(v, (counts.get(v) ?? 0) + 1);
        if (playable?.has(e.id)) legal.set(v, (legal.get(v) ?? 0) + 1);
      }
    }
    return [...counts]
      .map(([value, count]) => ({
        value,
        label: value,
        count,
        ...(playable ? { playableCount: legal.get(value) ?? 0 } : {}),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  };
  const candidateCodes = new Set<number>(Object.keys(dict?.sets ?? {}).map(Number));
  for (const row of Object.values(native?.entries ?? {}))
    for (const code of row[2]?.[11] ?? []) {
      candidateCodes.add(code);
      if ((code & 0xfff) > 0) candidateCodes.add(code & 0xfff);
    }
  const byFamily = new Map<number, number[]>();
  for (const code of candidateCodes) {
    const family = code & 0xfff;
    const bucket = byFamily.get(family) ?? [];
    bucket.push(code);
    byFamily.set(family, bucket);
  }
  const counts = new Map<number, number>();
  const legal = new Map<number, number>();
  for (const e of entries) {
    const codes = native?.entries[e.id]?.[2]?.[11] ?? [];
    const matched = new Set<number>();
    for (const code of codes)
      for (const candidate of byFamily.get(code & 0xfff) ?? [])
        if (isSetMember([code], candidate)) matched.add(candidate);
    for (const candidate of matched) {
      counts.set(candidate, (counts.get(candidate) ?? 0) + 1);
      if (playable?.has(e.id)) legal.set(candidate, (legal.get(candidate) ?? 0) + 1);
    }
  }
  const sets = [...counts]
    .map(([code, count]) => ({
      value: String(code),
      label: displaySetLabel(dict, code, lang),
      aliases: [
        setLabel(dict, code, 'en'),
        setLabel(dict, code, 'it'),
        '0x' + code.toString(16),
      ].join(' '),
      count,
      ...(playable ? { playableCount: legal.get(code) ?? 0 } : {}),
    }))
    .sort((a, b) => a.label.localeCompare(b.label) || Number(a.value) - Number(b.value));
  return {
    archetypes: group('archetype'),
    types: group('type'),
    races: group('race'),
    attributes: group('attribute'),
    sets,
  };
}
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\bgy\b/g, 'graveyard');
}

/** Discovery only, not an archetype membership assertion. All words must be present in one name. */
export function matchesNameTerms(name: string, query: string): boolean {
  const words = normalizeSearchText(query).match(/[\p{L}\p{N}]+/gu) ?? [];
  const normalized = normalizeSearchText(name);
  return words.length > 0 && words.every((word) => normalized.includes(word));
}
