import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openDatabase, readMeta, REPO_ROOT } from './database';
import { correctPrintedStats } from './printed-stat-corrections';
import { reconcileVerifiedSetcodes } from './reconcile-setcodes';
import { seriesNamesForCard } from './effect-parser';
import { MECHANIC_ENRICHMENT_PAIRS, MECHANIC_TAGS, type MechanicTag } from './mechanic-tags';
import { MATCHUP_DEFINITIONS } from './matchup-index';

const EXPORT_PATH = join(REPO_ROOT, 'src', 'assets', 'data', 'card-knowledge', 'related.json');
const MAX_RELATED_PER_CARD = 22;
const MAX_PER_RELATION = 5;
const MAX_PER_RELATION_GY = 8;
const MAX_PER_RELATION_LOW = 2;
const MAX_MENTIONS = 10;
// Export all structured effects; presentation limits must not truncate engine input.

const RELATION_PRIORITY = [
  'engine',
  'gy_synergy',
  'search_target',
  'mentions_card',
  'shared_mention',
  'series',
  'archetype',
] as const;

const LOW_PRIORITY_RELATIONS = new Set<string>(['archetype']);

interface RelatedRow {
  source_id: number;
  target_id: number;
  relation: string;
  score: number;
  target_name: string;
  target_archetype: string | null;
  target_race: string | null;
  target_attribute: string | null;
  target_tcg_date: string | null;
  target_ban_tcg: string | null;
}

interface ExportedRelated {
  id: number;
  name: string;
  relation: string;
  score: number;
  archetype: string | null;
  race: string | null;
  attribute: string | null;
  tcgDate: string | null;
  banTcg: string | null;
  imageSmall: string;
}

interface ExportedEffect {
  kind: string;
  payload: Record<string, unknown>;
}

interface ExportedCardEntry {
  name: string;
  level: number | null;
  atk: number | null;
  def: number | null;
  setcodes: number[];
  isExtraDeck: boolean;
  tags: string[];
  series: string[];
  mentions: string[];
  effects: ExportedEffect[];
  related: ExportedRelated[];
  race: string | null;
  attribute: string | null;
  type: string;
}

interface ExportedRosterMember {
  id: number;
  name: string;
  type: string;
  race: string | null;
  attribute: string | null;
  archetype: string | null;
  tcgDate: string | null;
  banTcg: string | null;
  imageSmall: string;
}

interface ExportPayload {
  version: number;
  generatedAt: string;
  cardCount: number;
  entries: Record<string, ExportedCardEntry>;
  catalog: Record<string, ExportedRosterMember>;
  archetypes: Record<string, ExportedRosterMember[]>;
  seriesIndex: Record<string, ExportedRosterMember[]>;
  raceIndex: Record<string, ExportedRosterMember[]>;
  mechanicIndex: Record<string, ExportedRosterMember[]>;
  mechanicSynergies: Array<{ trigger: string; response: string; relation: string }>;
  matchupIndex: Record<string, ExportedRosterMember[]>;
  matchupCatalog: Array<{ key: string; labels: string[] }>;
}

const MECHANIC_TAG_SET = new Set<string>(MECHANIC_TAGS);
const RESPONSE_TAGS = new Set<MechanicTag>(MECHANIC_ENRICHMENT_PAIRS.map((pair) => pair.response));
const MECHANIC_INDEX_DEFAULT_CAP = 220;
const RACE_INDEX_CAP = 120;
const MECHANIC_INDEX_CAPS: Partial<Record<MechanicTag, number>> = {
  draw: 240,
  special_summons: 220,
  ss_from_hand: 200,
  ss_from_gy: 320,
  ss_from_deck: 200,
  gy_interaction: 320,
  gy_effect: 320,
  revives_from_gy: 280,
  hand_to_gy: 240,
  sends_to_gy: 280,
  discards: 240,
  self_to_gy: 240,
  hand_trap: 140,
  negates: 140,
};

const MECHANIC_INDEX_STAPLES = new Set(
  [
    'Mezuki',
    'Plaguespreader Zombie',
    'Goblin Zombie',
    'Uni-Zombie',
    'Gozuki',
    'Zombie Master',
    'Foolish Burial',
    'Armageddon Knight',
    'Dark Grepher',
    'Mathematician',
    'Lonefire Blossom',
    'Maxx "C"',
    'Effect Veiler',
    'Ash Blossom & Joyous Spring',
  ].map((name) => name.toLowerCase()),
);

function pickDiversifiedRelated(rows: RelatedRow[]): ExportedRelated[] {
  const relationMap = new Map<string, RelatedRow[]>();

  for (const row of rows) {
    const bucket = relationMap.get(row.relation) ?? [];
    bucket.push(row);
    relationMap.set(row.relation, bucket);
  }

  const picked: ExportedRelated[] = [];

  for (const relation of RELATION_PRIORITY) {
    const bucket = relationMap.get(relation) ?? [];
    bucket.sort((a, b) => {
      if (relation === 'gy_synergy') {
        const stapleA = MECHANIC_INDEX_STAPLES.has(a.target_name.toLowerCase()) ? 1 : 0;
        const stapleB = MECHANIC_INDEX_STAPLES.has(b.target_name.toLowerCase()) ? 1 : 0;
        if (stapleA !== stapleB) {
          return stapleB - stapleA;
        }
      }
      return b.score - a.score || a.target_name.localeCompare(b.target_name);
    });
    const limit = LOW_PRIORITY_RELATIONS.has(relation)
      ? MAX_PER_RELATION_LOW
      : relation === 'gy_synergy'
        ? MAX_PER_RELATION_GY
        : MAX_PER_RELATION;
    for (const row of bucket.slice(0, limit)) {
      if (picked.length >= MAX_RELATED_PER_CARD) {
        return picked;
      }
      picked.push({
        id: row.target_id,
        name: row.target_name,
        relation: row.relation,
        score: row.score,
        archetype: row.target_archetype,
        race: row.target_race,
        attribute: row.target_attribute,
        tcgDate: row.target_tcg_date,
        banTcg: row.target_ban_tcg,
        imageSmall: `https://images.ygoprodeck.com/images/cards_small/${row.target_id}.jpg`,
      });
    }
  }

  for (const [relation, bucket] of relationMap) {
    if ((RELATION_PRIORITY as readonly string[]).includes(relation)) {
      continue;
    }
    for (const row of bucket.slice(0, 2)) {
      if (picked.length >= MAX_RELATED_PER_CARD) {
        return picked;
      }
      picked.push({
        id: row.target_id,
        name: row.target_name,
        relation: row.relation,
        score: row.score,
        archetype: row.target_archetype,
        race: row.target_race,
        attribute: row.target_attribute,
        tcgDate: row.target_tcg_date,
        banTcg: row.target_ban_tcg,
        imageSmall: `https://images.ygoprodeck.com/images/cards_small/${row.target_id}.jpg`,
      });
    }
  }

  return picked;
}

async function main(): Promise<void> {
  const db = openDatabase();
  const meta = readMeta();

  const rows = db
    .prepare(
      `SELECT
        r.source_id,
        r.target_id,
        r.relation,
        r.score,
        c.name AS target_name,
        c.archetype AS target_archetype,
        c.race AS target_race,
        c.attribute AS target_attribute,
        c.tcg_date AS target_tcg_date,
        c.ban_tcg AS target_ban_tcg
      FROM card_relations r
      JOIN cards c ON c.id = r.target_id
      ORDER BY r.source_id, r.score DESC, c.name ASC`,
    )
    .all() as RelatedRow[];

  const tagRows = db
    .prepare('SELECT card_id, tag FROM card_tags WHERE source IN (?, ?, ?)')
    .all('rule', 'format', 'category') as Array<{ card_id: number; tag: string }>;

  const ruleTagRows = db
    .prepare('SELECT card_id, tag FROM card_tags WHERE source = ?')
    .all('rule') as Array<{ card_id: number; tag: string }>;

  const seriesRows = db
    .prepare(
      `SELECT id, name, type, race, attribute, archetype, tcg_date, ban_tcg
       FROM cards
       WHERE archetype IS NOT NULL AND archetype != ''`,
    )
    .all() as Array<{
    id: number;
    name: string;
    type: string;
    race: string | null;
    attribute: string | null;
    archetype: string;
    tcg_date: string | null;
    ban_tcg: string | null;
    level: number | null;
    atk: number | null;
    def: number | null;
    setcode_json: string | null;
    is_extra_deck: number;
  }>;

  const allCards = db
    .prepare(
      `SELECT id, name, type, race, attribute, archetype, tcg_date, ban_tcg, level, atk, def, setcode_json, is_extra_deck FROM cards`,
    )
    .all() as Array<{
    id: number;
    name: string;
    type: string;
    race: string | null;
    attribute: string | null;
    archetype: string | null;
    tcg_date: string | null;
    ban_tcg: string | null;
    level: number | null;
    atk: number | null;
    def: number | null;
    setcode_json: string | null;
    is_extra_deck: number;
  }>;

  const mentionRows = db
    .prepare('SELECT card_id, mention FROM card_mentions WHERE source = ? ORDER BY mention ASC')
    .all('rule') as Array<{ card_id: number; mention: string }>;

  const effectRows = db
    .prepare('SELECT card_id, payload_json FROM card_effects WHERE source = ?')
    .all('rule') as Array<{ card_id: number; payload_json: string }>;

  db.close();

  const tagsByCard = new Map<number, string[]>();
  for (const row of tagRows) {
    const bucket = tagsByCard.get(row.card_id) ?? [];
    bucket.push(row.tag);
    tagsByCard.set(row.card_id, bucket);
  }

  const mentionsByCard = new Map<number, string[]>();
  for (const row of mentionRows) {
    const bucket = mentionsByCard.get(row.card_id) ?? [];
    if (!bucket.includes(row.mention)) {
      bucket.push(row.mention);
    }
    mentionsByCard.set(row.card_id, bucket);
  }

  const effectsByCard = new Map<number, ExportedEffect[]>();
  for (const row of effectRows) {
    const payload = JSON.parse(row.payload_json) as Record<string, unknown>;
    const kind = String(payload.kind ?? 'unknown');
    const bucket = effectsByCard.get(row.card_id) ?? [];
    bucket.push({ kind, payload });
    effectsByCard.set(row.card_id, bucket);
  }

  const seriesByCard = new Map<number, string[]>();
  for (const row of seriesRows) {
    seriesByCard.set(row.id, [row.archetype]);
  }
  for (const card of allCards) {
    const series = new Set(seriesByCard.get(card.id) ?? []);
    for (const token of seriesNamesForCard({ name: card.name, archetype: card.archetype })) {
      series.add(token);
    }
    // NOTE: deliberately not adding series tokens from the mentions_photon/mentions_galaxy
    // tags here — those fire from a bare name/archetype word match (see mechanic-tags.ts)
    // and reintroduce the exact "Galaxy-Eyes Photon Dragon" != "Photon" archetype
    // conflation that seriesNamesForCard above already handles correctly. Real archetype
    // membership already flows from row.archetype via seriesRows above.
    if (series.size > 0) {
      seriesByCard.set(card.id, [...series]);
    }
  }

  const toRosterMember = (row: {
    id: number;
    name: string;
    type: string;
    race?: string | null;
    attribute?: string | null;
    archetype: string | null;
    tcg_date: string | null;
    ban_tcg: string | null;
  }): ExportedRosterMember => ({
    id: row.id,
    name: row.name,
    type: row.type,
    race: row.race ?? null,
    attribute: row.attribute ?? null,
    archetype: row.archetype,
    tcgDate: row.tcg_date,
    banTcg: row.ban_tcg,
    imageSmall: `https://images.ygoprodeck.com/images/cards_small/${row.id}.jpg`,
  });

  const archetypes: Record<string, ExportedRosterMember[]> = {};
  for (const row of seriesRows) {
    const bucket = archetypes[row.archetype] ?? [];
    bucket.push(toRosterMember(row));
    archetypes[row.archetype] = bucket;
  }
  for (const members of Object.values(archetypes)) {
    members.sort((a, b) => a.name.localeCompare(b.name));
  }

  const seriesIndex: Record<string, ExportedRosterMember[]> = {};
  for (const card of allCards) {
    const tokens = seriesNamesForCard({ name: card.name, archetype: card.archetype });
    const member = toRosterMember(card);
    for (const token of tokens) {
      const bucket = seriesIndex[token] ?? [];
      if (!bucket.some((entry) => entry.id === member.id)) {
        bucket.push(member);
        seriesIndex[token] = bucket;
      }
    }
  }
  for (const members of Object.values(seriesIndex)) {
    members.sort((a, b) => a.name.localeCompare(b.name));
  }

  const cardsById = new Map(allCards.map((card) => [card.id, card]));
  const mechanicBuckets = new Map<string, ExportedRosterMember[]>();
  for (const row of ruleTagRows) {
    if (!MECHANIC_TAG_SET.has(row.tag) || !RESPONSE_TAGS.has(row.tag as MechanicTag)) {
      continue;
    }
    const card = cardsById.get(row.card_id);
    if (!card) {
      continue;
    }
    const bucket = mechanicBuckets.get(row.tag) ?? [];
    bucket.push(toRosterMember(card));
    mechanicBuckets.set(row.tag, bucket);
  }

  const mechanicIndex: Record<string, ExportedRosterMember[]> = {};
  for (const [tag, members] of mechanicBuckets) {
    const cap = MECHANIC_INDEX_CAPS[tag as MechanicTag] ?? MECHANIC_INDEX_DEFAULT_CAP;
    const unique = new Map<number, ExportedRosterMember>();
    for (const member of members) {
      unique.set(member.id, member);
    }
    mechanicIndex[tag] = [...unique.values()]
      .sort((a, b) => {
        const stapleA = MECHANIC_INDEX_STAPLES.has(a.name.toLowerCase()) ? 1 : 0;
        const stapleB = MECHANIC_INDEX_STAPLES.has(b.name.toLowerCase()) ? 1 : 0;
        if (stapleA !== stapleB) {
          return stapleB - stapleA;
        }
        // Prefer older / classic engine pieces over alphabetical flood (Athena…).
        return a.id - b.id || a.name.localeCompare(b.name);
      })
      .slice(0, cap);
  }

  const raceBuckets = new Map<string, ExportedRosterMember[]>();
  for (const card of allCards) {
    if (!card.race || !card.type.toLowerCase().includes('monster')) {
      continue;
    }
    const key = card.race;
    const bucket = raceBuckets.get(key) ?? [];
    bucket.push(toRosterMember(card));
    raceBuckets.set(key, bucket);
  }
  const gyPartnerTagBonus = new Set([
    'gy_effect',
    'gy_interaction',
    'ss_from_gy',
    'revives_from_gy',
    'self_to_gy',
    'sends_to_gy',
    'hand_to_gy',
    'mills',
    'discards',
    'searches_monster',
    'searches_deck',
  ]);
  const raceIndex: Record<string, ExportedRosterMember[]> = {};
  for (const [race, members] of raceBuckets) {
    const unique = new Map<number, ExportedRosterMember>();
    for (const member of members) {
      unique.set(member.id, member);
    }
    raceIndex[race] = [...unique.values()]
      .sort((a, b) => {
        const stapleA = MECHANIC_INDEX_STAPLES.has(a.name.toLowerCase()) ? 1 : 0;
        const stapleB = MECHANIC_INDEX_STAPLES.has(b.name.toLowerCase()) ? 1 : 0;
        if (stapleA !== stapleB) {
          return stapleB - stapleA;
        }
        const tagsA = tagsByCard.get(a.id) ?? [];
        const tagsB = tagsByCard.get(b.id) ?? [];
        const gyA = tagsA.some((tag) => gyPartnerTagBonus.has(tag)) ? 1 : 0;
        const gyB = tagsB.some((tag) => gyPartnerTagBonus.has(tag)) ? 1 : 0;
        if (gyA !== gyB) {
          return gyB - gyA;
        }
        return a.id - b.id || a.name.localeCompare(b.name);
      })
      .slice(0, RACE_INDEX_CAP);
  }

  const mechanicSynergies = MECHANIC_ENRICHMENT_PAIRS.map((pair) => ({
    trigger: pair.trigger,
    response: pair.response,
    relation: pair.relation,
  }));

  const tagRowsByTag = new Map<string, number[]>();
  for (const row of ruleTagRows) {
    const bucket = tagRowsByTag.get(row.tag) ?? [];
    bucket.push(row.card_id);
    tagRowsByTag.set(row.tag, bucket);
  }

  const matchupIndex: Record<string, ExportedRosterMember[]> = {};
  for (const def of MATCHUP_DEFINITIONS) {
    const candidates = new Map<number, ExportedRosterMember>();
    for (const tag of def.tags) {
      for (const cardId of tagRowsByTag.get(tag) ?? []) {
        const card = cardsById.get(cardId);
        if (!card) {
          continue;
        }
        if (def.archetypeHints.some((hint) => card.archetype === hint)) {
          continue;
        }
        candidates.set(card.id, toRosterMember(card));
      }
    }
    for (const card of allCards) {
      if (!def.namePatterns.some((pattern) => pattern.test(card.name))) {
        continue;
      }
      if (def.archetypeHints.some((hint) => card.archetype === hint)) {
        continue;
      }
      candidates.set(card.id, toRosterMember(card));
    }
    matchupIndex[def.key] = [...candidates.values()]
      .sort((a, b) => {
        const stapleA = a.archetype ? 1 : 0;
        const stapleB = b.archetype ? 1 : 0;
        return stapleA - stapleB || a.name.localeCompare(b.name);
      })
      .slice(0, def.cap);
  }

  const matchupCatalog = MATCHUP_DEFINITIONS.map((def) => ({
    key: def.key,
    labels: def.labels,
  }));

  const rowsBySource = new Map<number, RelatedRow[]>();
  for (const row of rows) {
    const bucket = rowsBySource.get(row.source_id) ?? [];
    bucket.push(row);
    rowsBySource.set(row.source_id, bucket);
  }

  const cardById = new Map(allCards.map((card) => [card.id, card]));

  const entries: Record<string, ExportedCardEntry> = {};
  const allCardIds = new Set<number>([
    ...allCards.map((card) => card.id),
    ...tagsByCard.keys(),
    ...rowsBySource.keys(),
    ...mentionsByCard.keys(),
    ...effectsByCard.keys(),
  ]);

  for (const cardId of allCardIds) {
    const sourceRows = rowsBySource.get(cardId) ?? [];
    const card = cardById.get(cardId);
    entries[String(cardId)] = {
      name: card?.name ?? `Card #${cardId}`,
      level: card?.level ?? null,
      atk: card?.atk ?? null,
      def: card?.def ?? null,
      setcodes: card?.setcode_json ? JSON.parse(card.setcode_json) : [],
      isExtraDeck: !!card?.is_extra_deck,
      tags: tagsByCard.get(cardId) ?? [],
      series: seriesByCard.get(cardId) ?? [],
      mentions: (mentionsByCard.get(cardId) ?? []).slice(0, MAX_MENTIONS),
      effects: effectsByCard.get(cardId) ?? [],
      related: sourceRows.length > 0 ? pickDiversifiedRelated(sourceRows) : [],
      race: card?.race ?? null,
      attribute: card?.attribute ?? null,
      type: card?.type ?? 'Card',
    };
  }

  const nativePath = join(
    REPO_ROOT,
    'src',
    'assets',
    'data',
    'card-knowledge',
    'native-metadata.json',
  );
  const rosterPath = join(REPO_ROOT, 'src', 'assets', 'data', 'card-knowledge', 'roster.json');
  const facts = Object.entries(entries).map(([id, e]) => ({
    id: Number(id),
    name: e.name,
    setcodes: e.setcodes,
  }));
  const reconciled = reconcileVerifiedSetcodes(
    facts,
    JSON.parse(readFileSync(nativePath, 'utf8')),
    JSON.parse(readFileSync(rosterPath, 'utf8')),
  );
  for (const row of reconciled.cards) {
    const e = entries[row.id];
    entries[row.id] = correctPrintedStats(row.id, { ...e, setcodes: row.setcodes });
  }

  const payload: ExportPayload = {
    version: 7,
    generatedAt: new Date().toISOString(),
    cardCount: meta?.totalCards ?? Object.keys(entries).length,
    entries,
    catalog: Object.fromEntries(allCards.map((card) => [String(card.id), toRosterMember(card)])),
    archetypes,
    seriesIndex,
    raceIndex,
    mechanicIndex,
    mechanicSynergies,
    matchupIndex,
    matchupCatalog,
  };

  mkdirSync(join(REPO_ROOT, 'src', 'assets', 'data', 'card-knowledge'), { recursive: true });
  writeFileSync(EXPORT_PATH, JSON.stringify(payload), 'utf8');

  const sizeMb = (Buffer.byteLength(JSON.stringify(payload)) / (1024 * 1024)).toFixed(2);
  console.log(`Exported ${Object.keys(entries).length} card entries → ${EXPORT_PATH}`);
  console.log(`Approx size: ${sizeMb} MB`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
