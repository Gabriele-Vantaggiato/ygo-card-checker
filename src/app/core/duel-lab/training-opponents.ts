import type { LabCard, ReferenceDeck } from './deck.models';
import { deckErrors } from './deck-rules';
// Public community decklists, attributed to the respective creators.
// These are practice opponents, NOT historical tournament references or sources for recommendations.
export const YGORD_0268_TRAINING: readonly (ReferenceDeck & { author: string })[] = [
  {
    id: 'ygord-0268-forest-mage-tier-2',
    name: 'YGORD Training - Forest Mage',
    archetype: 'YGORD Training: Forest Mage',
    url: 'https://github.com/Thronior/ygo-rogue-duelist/blob/v0.2.68/assets/data/decks/forest-mage-tier-2.ydk',
    author: 'UberTrainer3000',
    main: [
      47606319, 47606319, 47606319, 7489323, 7489323, 7489323, 97017120, 97017120, 97017120,
      56594520, 56594520, 56594520, 76305638, 76305638, 76305638, 38479725, 59820352, 59820352,
      73915051, 82828051, 98374133, 98374133, 92736188, 13039848, 13039848, 13039848, 88696724,
      88696724, 24094653, 24094653, 33951077, 26932788, 4849037, 5405694, 44095762, 53582587,
      78613627, 42129512, 75500286, 68846917,
    ],
    extra: [27134689, 32751480],
    side: [],
  },
  {
    id: 'ygord-0268-knights-of-jackal-tier-2',
    name: 'YGORD Training - Knights of Jackal',
    archetype: 'YGORD Training: Knights of Jackal',
    url: 'https://github.com/Thronior/ygo-rogue-duelist/blob/v0.2.68/assets/data/decks/knights-of-jackal-tier-2.ydk',
    author: 'Xaddgx',
    main: [
      80921533, 80921533, 80921533, 73628505, 73628505, 73628505, 13386503, 13386503, 13386503,
      98745000, 98745000, 98745000, 16268841, 16268841, 16268841, 58551308, 58551308, 58551308,
      65403020, 65403020, 65403020, 32362575, 32362575, 32362575, 46820049, 46820049, 46820049,
      68400115, 68400115, 49251811, 43434803, 43434803, 43434803, 3056267, 3056267, 3056267,
      70368879, 88240808, 88240808, 88240808,
    ],
    extra: [],
    side: [],
  },
  {
    id: 'ygord-0268-ocean-mage-tier-2',
    name: 'YGORD Training - Ocean Mage',
    archetype: 'YGORD Training: Ocean Mage',
    url: 'https://github.com/Thronior/ygo-rogue-duelist/blob/v0.2.68/assets/data/decks/ocean-mage-tier-2.ydk',
    author: 'UberTrainer3000',
    main: [
      8201910, 8201910, 8201910, 40916023, 40916023, 40916023, 218704, 218704, 218704, 57839750,
      57839750, 57839750, 2370081, 2370081, 2370081, 82999629, 82999629, 82999629, 18318842,
      81306586, 92084010, 62543393, 98434877, 12174035, 49669730, 49669730, 295517, 295517, 295517,
      51562916, 51562916, 96947648, 96947648, 96947648, 7935043, 62279055, 18605135, 73628505,
      44095762, 36468556,
    ],
    extra: [],
    side: [],
  },
  {
    id: 'ygord-0268-sebek-tier-2',
    name: 'YGORD Training - Sebek',
    archetype: 'YGORD Training: Sebek',
    url: 'https://github.com/Thronior/ygo-rogue-duelist/blob/v0.2.68/assets/data/decks/sebek-tier-2.ydk',
    author: 'UberTrainer3000',
    main: [
      69140098, 69140098, 69140098, 35762283, 35762283, 35762283, 7902349, 44519536, 70903634,
      8124921, 33396948, 4042268, 4042268, 4042268, 13039848, 13039848, 13039848, 549481, 549481,
      549481, 85639257, 85639257, 85639257, 15025844, 15025844, 15025844, 14898066, 14898066,
      14898066, 38445524, 38445524, 38445524, 58831685, 58831685, 58831685, 79182538, 79182538,
      79182538, 24311372, 87322377,
    ],
    extra: [],
    side: [],
  },
];
export function validTrainingOpponents(catalog: ReadonlyMap<number, LabCard>): ReferenceDeck[] {
  return YGORD_0268_TRAINING.filter((d) => !deckErrors(d, catalog).length).map((d) => ({
    ...d,
    main: [...d.main],
    extra: [...d.extra],
    side: [...d.side],
  }));
}
