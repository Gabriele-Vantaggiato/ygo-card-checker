export type LabDeck = { main: number[]; extra: number[]; side: number[] };
export type LabCard = {
  id: number;
  name: string;
  type: string;
  race?: string | null;
  attribute?: string | null;
  archetype?: string | null;
  setcodes?: readonly number[];
  isExtraDeck?: boolean;
  level?: number | null;
  tcgDate?: string | null;
  imageSmall?: string;
  max: number;
};
export type ReferenceDeck = LabDeck & {
  id: string;
  name: string;
  archetype?: string;
  url?: string;
};
export type Candidate = {
  card: LabCard;
  score: number;
  cohortHits: number;
  cohortSize: number;
  globalHits: number;
  reasons: string[];
  roles: readonly string[];
};
export type HandRecord = {
  cards: number[];
  opener: boolean;
  pair: boolean;
  math: boolean;
  obedience: boolean;
  naturia: boolean;
};
export type HandReport = {
  trials: number;
  seed: number;
  size: number;
  handSize: number;
  markedCopies: number;
  openerRate: number | null;
  exactOpener: number | null;
  pairRate: number | null;
  mathRate: number | null;
  obedienceRate: number | null;
  naturiaRate: number | null;
  cardObservations?: { id: number; seen: number; noMarker: number; duplicates: number }[];
  examples: HandRecord[];
  withoutMarker: HandRecord[];
};
