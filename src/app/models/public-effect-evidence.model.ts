/** Compact source-by-source crosswalk. Evidence is not a historical ruling. */
export type PublicEvidenceRow = readonly [
  sources: number,
  publicConflict: number | null,
  mdLocalConflict: number | null,
  arenaIdConflict: number | null,
  mdCategory: number | null,
  rdCategory: number | null,
  mdSlots: number | null,
  rdSlots: number | null,
  scriptTags: readonly number[],
  mdPromptTags: readonly number[],
  rdPromptTags: readonly number[],
];
export interface PublicEffectComparison {
  version: 1;
  sourceRevisions: Record<string, string>;
  fields: string[];
  tagDictionary: string[];
  coverage: { all: Record<string, number>; hat: Record<string, number> };
  cards: Record<string, PublicEvidenceRow>;
}
export const EFFECT_EVIDENCE_LABELS = {
  'atk-def': ['ATK/DEF modification', 'Modifica ATK/DEF'],
  'attach-material': ['Attach Xyz material', 'Attacca materiale Xyz'],
  'attack-modifier': ['ATK update', 'Aggiornamento ATK'],
  banish: ['Banish', 'Bandisce'],
  'banished-activation': [
    'Effect registered in banished zone',
    'Effetto registrato nella zona bandita',
  ],
  'banished-trigger': ['Banish trigger', 'Trigger di banish'],
  'battle-phase': ['Battle Phase', 'Battle Phase'],
  continuous: ['Continuous effect', 'Effetto continuo'],
  control: ['Change control', 'Cambia controllo'],
  counter: ['Counter operation', 'Operazione segnalini'],
  damage: ['Effect damage', 'Danno da effetto'],
  'deck-disruption': ['Deck disruption', 'Interazione con Deck'],
  destroy: ['Destroy', 'Distrugge'],
  'detach-cost': ['Detaches as cost', 'Stacca per costo'],
  'detach-material': ['Detach material operation', 'Operazione distacco materiale'],
  discard: ['Discard', 'Scarta'],
  'discard-cost': ['Discard cost', 'Scarto per costo'],
  'discard-effect': ['Discard by effect', 'Scarto per effetto'],
  draw: ['Draw', 'Pesca'],
  'draw-phase': ['Draw Phase', 'Draw Phase'],
  'end-phase': ['End Phase', 'End Phase'],
  equip: ['Equip', 'Equipaggia'],
  'extra-attack': ['Additional attack', 'Attacco aggiuntivo'],
  'field-activation': ['Effect registered on field', 'Effetto registrato sul terreno'],
  fusion: ['Fusion operation', 'Operazione Fusione'],
  'grave-action': ['Graveyard action', 'Interazione cimitero'],
  'grave-activation': ['Effect registered in GY', 'Effetto registrato nel cimitero'],
  'grave-special-summon': [
    'Special Summon from GY category',
    'Categoria Evocazione Speciale dal GY',
  ],
  'grave-trigger': ['Sent to GY event', 'Evento invio al GY'],
  'hand-activation': ['Effect registered in hand', 'Effetto registrato in mano'],
  'hand-disruption': ['Hand disruption', 'Interazione mano'],
  ignition: ['Ignition effect', 'Effetto Ignition'],
  link: ['Link operation', 'Operazione Link'],
  negate: ['Negation', 'Negazione'],
  'normal-summon': ['Normal Summon', 'Evocazione Normale'],
  'once-limit': [
    'Activation count limit (scope varies)',
    'Limite di attivazione (ambito variabile)',
  ],
  pendulum: ['Pendulum operation', 'Operazione Pendulum'],
  position: ['Change position', 'Cambia posizione'],
  'quick-effect': ['Quick effect', 'Effetto rapido'],
  random: ['Coin/dice', 'Moneta/dado'],
  'recover-lp': ['Recover LP', 'Recupera LP'],
  'revive-limit': ['Revive limit registered', 'Limite rievocazione registrato'],
  ritual: ['Ritual operation', 'Operazione Rituale'],
  search: ['Search category', 'Categoria ricerca'],
  'special-summon': ['Special Summon', 'Evocazione Speciale'],
  'standby-phase': ['Standby Phase', 'Standby Phase'],
  'summoned-trigger': ['Summon event', 'Evento evocazione'],
  synchro: ['Synchro operation', 'Operazione Synchro'],
  'target-card': ['Card target flag', 'Flag bersaglia carta'],
  'to-deck': ['Send/return to Deck', 'Invia/rimette nel Deck'],
  'to-grave': ['Send to GY', 'Invia al GY'],
  'to-hand': ['Send/return to hand', 'Invia/rimette in mano'],
  token: ['Token', 'Pedina'],
  tribute: ['Tribute', 'Tributo'],
  trigger: ['Trigger effect', 'Effetto Trigger'],
  xyz: ['Xyz operation', 'Operazione Xyz'],
} as const;
export type EvidenceTag = keyof typeof EFFECT_EVIDENCE_LABELS;
export const evidenceTagOptions = Object.entries(EFFECT_EVIDENCE_LABELS).map(
  ([value, [en, it]]) => ({ value, en, it }),
);
export function evidenceLabel(key: string, english: boolean) {
  const label = EFFECT_EVIDENCE_LABELS[key as EvidenceTag];
  return label?.[english ? 0 : 1] ?? key;
}
export function validEvidenceFilter(value: string): boolean {
  if (['sources:both', 'sources:conflict', 'sources:unknown'].includes(value)) return true;
  const [source, tag, extra] = value.split(':');
  return (
    !extra &&
    ['script', 'md-prompt', 'rd-prompt'].includes(source) &&
    Object.hasOwn(EFFECT_EVIDENCE_LABELS, tag)
  );
}
export function matchesPublicEffectEvidence(
  index: PublicEffectComparison | undefined,
  id: number,
  value: string,
): boolean {
  const row = index?.cards[id];
  if (!row || !index) return false;
  const s = row[0];
  if (value === 'sources:both') return !!(s & (1 | 16)) && !!(s & (2 | 4 | 32 | 64));
  if (value === 'sources:conflict') return !!row[1];
  if (value === 'sources:unknown') return !(s & (1 | 2 | 4 | 16 | 32 | 64));
  if (!validEvidenceFilter(value)) return false;
  const [source, tag] = value.split(':');
  const idx = index.tagDictionary.indexOf(tag);
  return idx >= 0 && row[source === 'script' ? 8 : source === 'md-prompt' ? 9 : 10].includes(idx);
}

/** Export only public evidence and aggregate coverage; no private paths, scripts or player data. */
export function cardEvidenceManifest(index: PublicEffectComparison | undefined, id: number) {
  const row = index?.cards[id];
  if (!index || !row || !Number.isSafeInteger(id) || id <= 0) return null;
  const fields = (mask: number | null) =>
    mask === null ? null : index.fields.filter((_, i) => (mask & (1 << i)) !== 0);
  const tags = (ids: readonly number[]) =>
    [...new Set(ids.map((i) => index.tagDictionary[i]).filter(Boolean))].sort();
  const sources = [
    [1, 'MDPro4 public'],
    [2, 'YGORD base public'],
    [4, 'YGORD EDOPro import public'],
    [8, 'Arena ID only'],
    [16, 'MDPro4 local snapshot'],
    [32, 'YGORD local snapshot'],
    [64, 'All-in-One local snapshot'],
  ] as const;
  return {
    schema: 'ygocc.card-evidence.v1',
    cardId: id,
    sourceRevisions: { ...index.sourceRevisions },
    sources: sources.filter(([bit]) => !!(row[0] & bit)).map(([, name]) => name),
    conflicts: {
      publicNumeric: fields(row[1]),
      mdPublicVsLocal: fields(row[2]),
      arenaNumeric: fields(row[3]),
    },
    categoryMasks: { mdpro: row[4], ygord: row[5] },
    promptSlots: { mdpro: row[6], ygord: row[7] },
    tags: { lua: tags(row[8]), mdpro: tags(row[9]), ygord: tags(row[10]) },
    policy:
      'Evidence only; missing source is unknown, conflicts are not merged, HAT legality is separate.',
  };
}
