import { bag, type LabDeck } from '../../core/duel-lab/deck-engine';

export interface ArenaScenario {
  seed: number;
  seat: 0 | 1;
  cpu: 'rogue-goat' | 'hat-v1';
  opponent: string;
  opening: number[];
}

/** Portable setup only, never a current board, session ID, hidden cards or commands. */
export function arenaScenarioParams(s: ArenaScenario): Record<string, string> {
  return {
    scenario: '1',
    seed: String(s.seed),
    seat: String(s.seat),
    cpu: s.cpu,
    opponent: s.opponent,
    opening: s.opening.join(','),
  };
}

export function parseArenaScenario(
  query: { get(key: string): string | null },
  deck: LabDeck,
  opponentIds: readonly string[],
): ArenaScenario | null {
  if (query.get('scenario') !== '1') return null;
  const seed = query.get('seed') ?? '';
  const seat = query.get('seat');
  const cpu = query.get('cpu');
  const opponent = query.get('opponent') ?? '';
  const raw = query.get('opening') ?? '';
  if (
    !/^\d{1,10}$/.test(seed) ||
    Number(seed) > 0xffffffff ||
    (seat !== '0' && seat !== '1') ||
    (cpu !== 'rogue-goat' && cpu !== 'hat-v1') ||
    !opponentIds.includes(opponent) ||
    raw.length > 100 ||
    (raw && !/^\d+(,\d+)*$/.test(raw))
  )
    return null;
  const opening = raw ? raw.split(',').map(Number) : [];
  const copies = bag(deck.main);
  if (
    opening.length &&
    (opening.length !== (seat === '0' ? 6 : 5) ||
      [...bag(opening)].some(
        ([id, n]) => !Number.isSafeInteger(id) || id <= 0 || n > (copies.get(id) ?? 0),
      ))
  )
    return null;
  return { seed: Number(seed), seat: seat === '0' ? 0 : 1, cpu, opponent, opening };
}
