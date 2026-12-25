import type { LabCard } from './deck.models';
import { isSetMember, normalizeSearchText } from '../../models/search-dictionary.model';
export type FamilyDictionary = Record<string, readonly [string | null, string | null]>;
export type FamilyFilter = {
  value: string;
  label: string;
  main: number;
  extra: number;
  native: boolean;
};
const nativeCode = (x: string) => (/^set:\d{1,5}$/.test(x) ? Number(x.slice(4)) : null);
const editorialKey = (label: string) => 'label:' + encodeURIComponent(label);
export function cardFamilyKeys(card: LabCard): string[] {
  const values = new Set<string>();
  for (const code of card.setcodes ?? []) {
    if (!Number.isInteger(code) || code <= 0 || code > 65535) continue;
    if (code & 4095) values.add('set:' + (code & 4095));
    values.add('set:' + code);
  }
  if (card.archetype) values.add(editorialKey(card.archetype));
  return [...values];
}
export function matchesFamily(card: LabCard, value: string): boolean {
  const code = nativeCode(value);
  return code !== null
    ? isSetMember(card.setcodes ?? [], code)
    : value.startsWith('label:')
      ? editorialKey(card.archetype ?? '') === value
      : card.archetype === value;
}
export function familyFacets(cards: Iterable<LabCard>, dict: FamilyDictionary): FamilyFilter[] {
  const options = new Map<string, FamilyFilter>();
  const knownNames = new Map<string, Set<number>>();
  const increment = (card: LabCard, value: string, label: string, native: boolean) => {
    const row = options.get(value) ?? { value, label, main: 0, extra: 0, native };
    if (card.isExtraDeck) row.extra++;
    else row.main++;
    options.set(value, row);
  };
  const all = [...cards];
  const byFamily = new Map<number, Set<number>>();
  const addCode = (code: number) => {
    if (!Number.isInteger(code) || code <= 0 || code > 65535) return;
    const base = code & 4095;
    if (!base) return;
    const bucket = byFamily.get(base) ?? new Set<number>();
    bucket.add(base);
    bucket.add(code);
    byFamily.set(base, bucket);
  };
  Object.keys(dict).forEach((key) => addCode(Number(key)));
  for (const card of all) for (const code of card.setcodes ?? []) addCode(code);
  for (const card of all) {
    const matched = new Set<number>();
    for (const code of card.setcodes ?? [])
      for (const candidate of byFamily.get(code & 4095) ?? [])
        if (isSetMember([code], candidate)) matched.add(candidate);
    for (const code of matched) {
      const pair = dict[String(code)],
        label = pair?.[0] || pair?.[1] || '0x' + code.toString(16).toUpperCase();
      for (const name of pair ?? [])
        if (name) {
          const key = normalizeSearchText(name),
            codes = knownNames.get(key) ?? new Set<number>();
          codes.add(code);
          knownNames.set(key, codes);
        }
      increment(card, 'set:' + code, label, true);
    }
  }
  const editorial = new Map<string, LabCard[]>();
  for (const card of all)
    if (card.archetype) {
      const group = editorial.get(card.archetype) ?? [];
      group.push(card);
      editorial.set(card.archetype, group);
    }
  for (const [label, members] of editorial) {
    const sameNameCodes = knownNames.get(normalizeSearchText(label)) ?? new Set<number>();
    const identical = [...sameNameCodes].some((code) => {
      const native = options.get('set:' + code);
      return (
        native &&
        native.main + native.extra === members.length &&
        members.every((card) => matchesFamily(card, 'set:' + code))
      );
    });
    if (!identical)
      for (const card of members) increment(card, editorialKey(label), label + ' (catalog)', false);
  }
  return [...options.values()].sort(
    (a, b) => a.label.localeCompare(b.label) || a.value.localeCompare(b.value),
  );
}
