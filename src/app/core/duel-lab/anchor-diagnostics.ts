import type { LabDeck } from './deck.models';
import { darkMagicianDirectOpening } from './anchor-planner';
import { sampleOpening } from './opening-sampler';

/** Only the two explicitly modeled direct routes. No counter, Prisma, defense or win assumptions. */
export function darkMagicianDirectRate(
  deck: LabDeck,
  seed: number,
  trials: number,
  handSize: number,
): number | null {
  if (!deck.main.includes(46986414) || trials < 1 || trials > 5000 || handSize > deck.main.length)
    return null;
  let hits = 0;
  for (let i = 0; i < trials; i++)
    if (darkMagicianDirectOpening(sampleOpening(deck.main, seed, i, handSize), deck)) hits++;
  return hits / trials;
}
