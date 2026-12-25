import { PERMANENT_NAMES } from './permanent-names.generated';
import type { DeckSection } from '../../models/decklist.model';
import type { BanlistSnapshot, BanlistStatus } from '../../models/ygo-format.model';
import type { FormatLegalityIndex } from '../../models/card-knowledge.model';
import type { LabDeck, LabCard } from './deck.models';
export const HAT_END = '2014-07-13';
export const SELECTION_SECTIONS: readonly DeckSection[] = ['main', 'extra', 'side'];
export const EMPTY_DECK = (): LabDeck => ({ main: [], extra: [], side: [] });
export const cloneDeck = (d: LabDeck): LabDeck => ({
  main: [...d.main],
  extra: [...d.extra],
  side: [...d.side],
});
const cap = (s?: BanlistStatus) =>
  s === 'Forbidden' ? 0 : s === 'Limited' ? 1 : s === 'Semi-Limited' ? 2 : 3;
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export const deckCopyName = (c: Pick<LabCard, 'id' | 'name'>) =>
  (PERMANENT_NAMES[c.id] ?? c.name).toLowerCase();
const blockedType = /Pendulum|Link|Skill Card|Token/i;
export function buildHatCatalog(
  gate: Omit<LabCard, 'max'>[],
  roster: Record<string, Pick<LabCard, 'tcgDate' | 'imageSmall'>>,
  list: BanlistSnapshot,
  indexed: FormatLegalityIndex,
  cutoff = HAT_END,
): Map<number, LabCard> {
  const out = new Map<number, LabCard>();
  for (const c of gate) {
    const row = roster[String(c.id)],
      date = row?.tcgDate;
    if (
      !indexed.playable[String(c.id)]?.includes('hat') ||
      (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > cutoff || date < '2002-03-08')) ||
      blockedType.test(c.type)
    )
      continue;
    const max = Math.min(
      indexed.maxCopies[String(c.id)]?.['hat'] ?? 0,
      cap(list.cards[String(c.id)] ?? list.nameIndex[normalize(c.name)]),
      cap(list.nameIndex[normalize(PERMANENT_NAMES[c.id] ?? c.name)]),
    );
    if (max > 0) out.set(c.id, { ...c, ...row, max });
  }
  return out;
}
export function bag(ids: readonly number[]) {
  const result = new Map<number, number>();
  for (const id of ids) result.set(id, (result.get(id) ?? 0) + 1);
  return result;
}
export function quantityByName(
  d: LabDeck,
  catalog: ReadonlyMap<number, LabCard>,
  card: LabCard,
): number {
  return [...d.main, ...d.extra, ...d.side].filter((id) => {
    const other = catalog.get(id);
    return !!other && deckCopyName(other) === deckCopyName(card);
  }).length;
}
export function deckErrors(d: LabDeck, catalog: ReadonlyMap<number, LabCard>): string[] {
  const errors: string[] = [];
  if (d.main.length < 40 || d.main.length > 60) errors.push('main-size');
  if (d.extra.length > 15) errors.push('extra-size');
  if (d.side.length > 15) errors.push('side-size');
  for (const [id, n] of bag([...d.main, ...d.extra, ...d.side])) {
    const c = catalog.get(id);
    if (!c) errors.push('card:' + id);
    else if (quantityByName(d, catalog, c) > c.max) errors.push('limit:' + id + ':' + c.max);
  }
  for (const id of d.main)
    if (catalog.get(id)?.isExtraDeck === true) errors.push('main-placement:' + id);
  for (const id of d.extra)
    if (catalog.has(id) && !catalog.get(id)?.isExtraDeck) errors.push('extra-placement:' + id);
  return [...new Set(errors)];
}
export function parseYdk(text: string): LabDeck {
  if (text.length > 100_000) throw Error('file-size');
  const deck = EMPTY_DECK();
  let section: DeckSection | null = null;
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '#main') section = 'main';
    else if (line === '#extra') section = 'extra';
    else if (line === '!side') section = 'side';
    else if (!line || line.startsWith('#') || line.startsWith('!')) {
      /* comment */
    } else if (
      !section ||
      !/^\d{1,10}$/.test(line) ||
      Number(line) <= 0 ||
      Number(line) > 0xffffffff
    )
      throw Error('invalid-ydk');
    else {
      deck[section].push(Number(line));
      if (deck.main.length + deck.extra.length + deck.side.length > 90)
        throw Error('too-many-cards');
    }
  }
  if (!deck.main.length) throw Error('empty-deck');
  return deck;
}
export function serializeYdk(d: LabDeck): string {
  return (
    '#main\n' +
    d.main.join('\n') +
    '\n#extra\n' +
    d.extra.join('\n') +
    '\n!side\n' +
    d.side.join('\n') +
    '\n'
  );
}
export function editDeck(
  d: LabDeck,
  section: DeckSection,
  add: number | null,
  remove: number | null,
  catalog: ReadonlyMap<number, LabCard>,
): LabDeck | null {
  const next = cloneDeck(d);
  if (remove !== null) {
    const i = next[section].indexOf(remove);
    if (i < 0) return null;
    next[section].splice(i, 1);
  }
  if (add !== null) {
    const c = catalog.get(add);
    if (!c || (section === 'main' && c.isExtraDeck) || (section === 'extra' && !c.isExtraDeck))
      return null;
    const max = section === 'main' ? 60 : 15;
    if (next[section].length >= max || quantityByName(next, catalog, c) >= c.max) return null;
    next[section].push(add);
  }
  return next;
}
