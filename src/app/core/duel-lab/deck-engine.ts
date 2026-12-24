// Stable domain entry point. Implementations are separated by responsibility.
export type {
  LabDeck,
  LabCard,
  ReferenceDeck,
  Candidate,
  HandRecord,
  HandReport,
} from './deck.models';
export {
  HAT_END,
  SELECTION_SECTIONS,
  EMPTY_DECK,
  cloneDeck,
  buildHatCatalog,
  bag,
  quantityByName,
  deckErrors,
  parseYdk,
  serializeYdk,
  editDeck,
} from './deck-rules';
export { sampleOpening, pairedSwapOpening, atLeastOne, evaluateHands } from './opening-sampler';
export { recommend } from './synergy-recommender';
export type { DuelOutcome } from './duel-comparison';
export { pairedWinDelta } from './duel-comparison';
export type { RankRoute, SeedBlueprint } from './rank-up';
export {
  rankUpRoutes,
  rank4Blueprint,
  rank4AstralHandAccess,
  rank4AstralAccess,
  directRank4Blueprint,
  modeledGoalAccess,
} from './rank-up';
