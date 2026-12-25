export interface ArenaCard {
  code: number | null;
  position: number;
  sequence: number;
  attack: number | null;
  defense: number | null;
}
export interface ArenaPlayer {
  monsters: (ArenaCard | null)[];
  spells: (ArenaCard | null)[];
  hand: ArenaCard[];
  handCount: number;
  deckCount: number;
  extraCount: number;
  grave: ArenaCard[];
  banished: ArenaCard[];
  extra: ArenaCard[];
}
export type ArenaZone =
  | 'HAND'
  | 'MZONE'
  | 'SZONE'
  | 'GRAVE'
  | 'REMOVED'
  | 'EXTRA'
  | 'DECK'
  | 'FZONE';
export interface ArenaAddress {
  owner: number;
  zone: ArenaZone;
  sequence: number;
}
export interface ArenaOption {
  action?: string;
  source?: ArenaAddress;
  destination?: ArenaAddress;
  id: number;
  label: string;
  code: number | null;
  effectText?: string;
}
export interface ArenaEffectSource {
  kind: 'offered' | 'chosen' | 'chain' | 'mandatory';
  code: number | null;
  player: number | null;
  source?: ArenaAddress;
  effectText: string | null;
  number?: number;
}
export type ArenaChainStatus = 'pending' | 'resolving' | 'resolved' | 'negated' | 'unknown';
export interface ArenaChainLink extends ArenaEffectSource {
  number: number;
  status: ArenaChainStatus;
}
export interface ArenaChain {
  id: number;
  active: boolean;
  links: ArenaChainLink[];
}
export interface ArenaPrompt {
  serial: number;
  source?: ArenaEffectSource | null;
  selectedCount?: number;
  requiredCount?: number;
  type: string;
  options: ArenaOption[];
  selection: ArenaOption[];
  min: number;
  max: number;
}
export interface ArenaState {
  turn: number;
  phase: string;
  player: number;
  seat: number;
  lp: number[];
  decisions: number;
  finished: { player: number } | null;
  capped: boolean;
  own: ArenaPlayer;
  enemy: ArenaPlayer;
  prompt: ArenaPrompt | null;
  chain?: ArenaChain;
}
export interface ArenaHint {
  serial: number;
  kind: string;
  label: string;
  basis: string;
}
export type ArenaCommand =
  | { serial: number; kind: 'option'; id: number }
  | { serial: number; kind: 'select'; ids: number[] }
  | { serial: number; kind: 'hint' | 'apply-hint' };
export interface ArchiveMonster {
  name: string | null;
  attack: number | null;
  defense: number | null;
  position: number;
}
export interface ArchiveScene {
  turn: number;
  mode: string;
  lp: number[];
  hand: string[];
  own: ArchiveMonster[];
  enemy: ArchiveMonster[];
  spells: string[];
  grave: string[];
  enemyGrave: string[];
  enemyHandCount: number | null;
  enemyBackCount: number;
  partial: boolean;
  answer: string;
}
export type DrillKind = 'opening' | 'chain' | 'recovery' | 'battle';
export interface AcademyDrill extends ArchiveScene {
  row: number;
  scene: number;
  op: number;
  kind: DrillKind;
}
export interface Academy {
  version: number;
  duels: number;
  positions: number;
  partial: number;
  counts: Record<DrillKind, number>;
  opponents: string[];
  deck: string;
  drills: AcademyDrill[];
}
export interface ArchiveDuel {
  row: number;
  opponent: string;
  positions: ArchiveScene[];
}
