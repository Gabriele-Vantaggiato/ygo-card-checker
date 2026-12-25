import { namedGoalInventory, resourceRoutePlans } from './resource-route-planner';
import { SUMMON_ROUTE_FACTS } from './summon-route-facts.generated';
import { PERMANENT_NAMES } from './permanent-names.generated';
import type { LabCard, LabDeck, ReferenceDeck } from './deck.models';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import { bag, cloneDeck, deckErrors, EMPTY_DECK, editDeck } from './deck-rules';
import { rank4Blueprint, directRank4Blueprint, rankUpRoutes } from './rank-up';
import { ANCHOR_FACTS } from './anchor-facts.generated';
import { independentAnchorFallback, namedAnchorFallback } from './anchor-fallbacks';
import { nativeBlueprint, nativeMarkers } from './native-planner';
import { bujinBlueprint, BUJIN_MARKERS } from './bujin-blueprint';
import { SUPPORT_INDEX } from './support-index.generated';
import {
  type SupportCue,
  type ResourceFilter,
  SupportTrait as S,
  hasTrait,
  familyMatches,
  isMonster,
  matchesResource,
  nameKey,
  selectiveFilter,
} from './support-model';
import { summonRequirement } from './summon-requirements';
import { nativeRecipe, matchFusion, matchSynchro, materialMatches } from './native-recipes';

export type AnchorPlanKind =
  | 'specialized'
  | 'reference'
  | 'evidence'
  | 'exploratory'
  | 'unsupported';
export type AnchorCandidate = { id: number; reasons: string[]; englishReasons: string[] };
export interface AnchorPlan {
  kind: AnchorPlanKind;
  deck: LabDeck | null;
  markers: number[];
  notes: string[];
  englishNotes: string[];
  candidates: AnchorCandidate[];
  referenceName?: string;
  accessClaim: 'specialized-model' | 'not-modeled';
}
const cue = (id: number): SupportCue | undefined => SUPPORT_INDEX[id];
const DARK_MAGICIAN = 46986414;
const DM_MARKERS = [79816536, 10667321, 99789342, 89312388, 73752131];
const DM_PACK: readonly [number, number][] = [
  [46986414, 3],
  [73752131, 3],
  [89312388, 3],
  [71413901, 3],
  [6061630, 2],
  [31560081, 1],
  [26082117, 2],
  [79816536, 3],
  [10667321, 3],
  [99789342, 2],
  [1784686, 3],
  [2314238, 1],
  [32807846, 1],
  [96765646, 2],
  [81439173, 1],
  [35539880, 2],
  [28553439, 2],
  [82382815, 2],
  [63391643, 1],
];
// Exact cards checked against HAT catalog and script/text, not modern-only support. A second Dark Magic Attack or Thousand Knives may be a side swap.
const DM_EXTRA = [98502113, 98502113, 75380687, 75380687, 80117527, 22110647, 16037007];
const DARK_NOTES = [
  'Summoner’s Art cerca Dark Magician (Normale Lv7); Ancient Rules lo Evoca dalla mano. Curtain è una seconda via dal Deck, ma non permette altre Evocazioni nello stesso turno.',
  'Skilled Dark Magician accumula tre Spell Counter per Evocare Dark Magician da mano, Deck o GY. Prisma, evocato Normalmente, può mandarlo dal Deck al GY rivelando Dark Paladin/Amulet Dragon; non è un’Evocazione di Dark Magician. ROTA cerca Prisma.',
  'Swing of Memories, Birthright e Magical Dimension estendono/recuperano risorse: Swing distrugge il Normale alla End Phase, Dimension richiede uno Spellcaster sul campo e un tributo. Eye of Timaeus apre Dark Paladin/Amulet Dragon soltanto con materiale appropriato sul campo.',
  'Champion’s Vigilance richiede un Normale Lv7+ sul campo; Dark Magic Attack richiede Dark Magician. Gagaga Magician può portarsi a Lv7 per gli Xyz con un vero Dark Magician. Nessuna promessa di board o vittoria: prova i duelli CPU.',
];
const DARK_EN = [
  'Summoner’s Art searches Dark Magician (Level 7 Normal); Ancient Rules summons it from hand. Curtain is a second route from Deck but forbids other summons that turn.',
  'Skilled Dark Magician needs three Spell Counters to summon Dark Magician from hand, Deck or GY. A Normal Summoned Prisma can send it from Deck to GY by revealing Dark Paladin/Amulet Dragon; this is not a Dark Magician summon. ROTA searches Prisma.',
  'Swing of Memories, Birthright and Magical Dimension extend/recover resources: Swing destroys the Normal at End Phase, Dimension requires a Spellcaster and a tribute. Eye of Timaeus opens Dark Paladin/Amulet Dragon only with the appropriate material on field.',
  'Champion’s Vigilance needs a Level 7+ Normal on field; Dark Magic Attack requires Dark Magician. Gagaga Magician can become Level 7 for Xyz with the actual Dark Magician. No guaranteed board or win: test CPU duels.',
];
function dmDeck(catalog: ReadonlyMap<number, LabCard>): LabDeck | null {
  let d = EMPTY_DECK();
  for (const [id, n] of DM_PACK)
    for (let i = 0; i < n; i++) {
      const next = editDeck(d, 'main', id, null, catalog);
      if (!next) return null;
      d = next;
    }
  for (const id of DM_EXTRA) {
    const next = editDeck(d, 'extra', id, null, catalog);
    if (!next) return null;
    d = next;
  }
  return deckErrors(d, catalog).length ? null : d;
}
function dmCandidates(): AnchorCandidate[] {
  return [
    {
      id: 79816536,
      reasons: ['Ricerca Normale Lv5+: Dark Magician Lv7'],
      englishReasons: ['Search Level 5+ Normal: Dark Magician Level 7'],
    },
    {
      id: 10667321,
      reasons: ['Evoca Normale Lv5+ dalla mano'],
      englishReasons: ['Summon Level 5+ Normal from hand'],
    },
    {
      id: 99789342,
      reasons: ['Evoca Dark Magician dal Deck; blocca altre Evocazioni quel turno'],
      englishReasons: ['Summon Dark Magician from Deck; no other summons that turn'],
    },
    {
      id: 73752131,
      reasons: ['Tre Spell Counter: accesso da mano/Deck/GY'],
      englishReasons: ['Three Spell Counters: access from hand/Deck/GY'],
    },
    {
      id: 89312388,
      reasons: ['Materiale nominato in Extra: prepara il GY'],
      englishReasons: ['Named Extra Deck material: setup GY'],
    },
    {
      id: 96765646,
      reasons: ['Recupero Normale dal GY; distruzione a End Phase'],
      englishReasons: ['Revive Normal from GY; destruction at End Phase'],
    },
    {
      id: 35539880,
      reasons: ['Rianima Normale dal GY in ATK'],
      englishReasons: ['Revive Normal from GY in ATK'],
    },
    {
      id: 1784686,
      reasons: ['Fusione da Dark Magician sul campo; verifica il motore'],
      englishReasons: ['Fusion from Dark Magician on field; verify in engine'],
    },
    {
      id: 82382815,
      reasons: ['Negazione con Normale Lv7+ già in campo'],
      englishReasons: ['Negation with Level 7+ Normal already on field'],
    },
  ];
}
// Only the two straightforward direct opening routes; not name-changing Prisma, counter build or follow-up.
export function darkMagicianDirectOpening(hand: readonly number[], deck: LabDeck): boolean {
  const left = bag(deck.main);
  for (const id of hand) {
    const n = left.get(id) ?? 0;
    if (n === 0) return false;
    left.set(id, n - 1);
  }
  return (
    (hand.includes(99789342) && (left.get(DARK_MAGICIAN) ?? 0) > 0) ||
    (hand.includes(10667321) &&
      (hand.includes(DARK_MAGICIAN) ||
        (hand.includes(79816536) && (left.get(DARK_MAGICIAN) ?? 0) > 0)))
  );
}
type EvidenceKind = 'named' | 'family' | 'target' | 'need' | 'discard' | 'grave' | 'role';
type Relation = { card: number; kind: EvidenceKind; weight: number; it: string; en: string };
const relation = (
  card: number,
  kind: EvidenceKind,
  weight: number,
  it: string,
  en: string,
): Relation => ({ card, kind, weight, it, en });
type RefInfo = {
  ref: ReferenceDeck;
  main: LabCard[];
  extra: LabCard[];
  ids: Set<number>;
  side: Set<number>;
  counts: Map<number, number>;
  referenced: Set<number>;
};
type Index = {
  cards: LabCard[];
  refs: RefInfo[];
  byId: Map<number, number[]>;
  bySide: Map<number, number[]>;
  bySet: Map<number, LabCard[]>;
  byNamed: Map<number, number[]>;
  families: Map<string, LabCard[]>;
  familyNames: Map<number, string[]>;
  targets: Map<number, Relation[]>;
  needs: Map<number, Relation[]>;
  roleBuckets: Map<string, LabCard[]>;
};
const caches = new WeakMap<object, WeakMap<object, Index>>();
function push<K, V>(m: Map<K, V[]>, k: K, v: V) {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
}
function knownFilter(f: ResourceFilter) {
  return !f.uncertain && selectiveFilter(f);
}
function narrowFilter(f: ResourceFilter) {
  return !!(
    f.named?.length ||
    f.families?.length ||
    (f.monsterKinds?.length && ((f.levelMin ?? 0) > 0 || f.levelMax != null)) ||
    ((f.races?.length || f.attributes?.length) && (f.levelMin != null || f.levelMax != null))
  );
}
const roleBucket = (card: LabCard, p: SemanticCardProfile | undefined) =>
  p?.roles
    .filter((role) =>
      ['starter', 'extender', 'boardbreaker', 'handtrap', 'floodgate'].includes(role),
    )
    .flatMap((role) =>
      p.outcomes.map(
        (outcome) =>
          `${card.type}|${isMonster(card) ? `${card.level ?? 0}|${card.attribute ?? ''}|${card.race ?? ''}` : ''}|${role}|${outcome}`,
      ),
    ) ?? [];
function makeIndex(
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  references: readonly ReferenceDeck[],
): Index {
  const cards = [...catalog.values()].sort((a, b) => a.id - b.id),
    refs: RefInfo[] = [],
    byId = new Map<number, number[]>(),
    bySide = new Map<number, number[]>(),
    bySet = new Map<number, LabCard[]>(),
    byNamed = new Map<number, number[]>(),
    families = new Map<string, LabCard[]>(),
    familyNames = new Map<number, string[]>(),
    targets = new Map<number, Relation[]>(),
    needs = new Map<number, Relation[]>(),
    roleBuckets = new Map<string, LabCard[]>();
  for (const ref of [...references].sort((a, b) => a.id.localeCompare(b.id))) {
    if (deckErrors(ref, catalog).length) continue;
    const main = ref.main.map((id) => catalog.get(id)!),
      extra = ref.extra.map((id) => catalog.get(id)!),
      ids = new Set([...ref.main, ...ref.extra]),
      side = new Set(ref.side),
      counts = bag([...ref.main, ...ref.extra]),
      referenced = new Set([...ids].flatMap((id) => cue(id)?.named ?? []));
    const i = refs.length;
    refs.push({ ref, main, extra, ids, side, counts, referenced });
    for (const id of ids) push(byId, id, i);
    for (const id of side) push(bySide, id, i);
  }
  // Only exact setcodes; broad/lore names are not evidence of shared archetype.
  for (const c of cards) {
    for (const code of new Set(c.setcodes ?? [])) push(bySet, code, c);
    for (const id of cue(c.id)?.named ?? [])
      if (id !== c.id && catalog.has(id)) push(byNamed, id, c.id);
    for (const key of roleBucket(c, profiles.get(c.id))) push(roleBuckets, key, c);
  }
  const fams = new Set(
    cards.flatMap((c) => [
      ...(cue(c.id)?.families ?? []),
      ...(cue(c.id)?.gates ?? []).flatMap((f) => f.families ?? []),
    ]),
  );
  const ignored = new Set([
    'chaos',
    'number',
    'number c',
    'cxyz',
    'dragon',
    'warrior',
    'greed',
    'forbidden',
    'd d',
  ]);
  for (const f of [...fams].sort()) {
    if (ignored.has(f)) continue;
    for (const c of cards)
      if (familyMatches(c, f)) {
        push(families, f, c);
        push(familyNames, c.id, f);
      }
  }
  // Cache a filter's candidate scan, then retain only a bounded set of positive reference-capable relations. No uncertain predicates are treated as exact.
  const filterCache = new Map<string, LabCard[]>();
  function matching(f: ResourceFilter) {
    const k = JSON.stringify(f);
    let hits = filterCache.get(k);
    if (!hits) {
      hits = cards.filter((c) => (f.zone === 'extra') === !!c.isExtraDeck && matchesResource(c, f));
      filterCache.set(k, hits);
    }
    return hits;
  }
  for (const c of cards) {
    const q = cue(c.id);
    if (!q) continue;
    for (const f of q.gates ?? []) {
      if (!knownFilter(f)) continue;
      const strong = narrowFilter(f),
        power = strong ? 18 : 7,
        kind = f.kind ?? 'condition';
      for (const hit of matching(f)) {
        if (hit.id === c.id || !matchesResource(hit, f, c.id)) continue;
        if (['search', 'summon', 'revive', 'send'].includes(kind))
          push(
            targets,
            hit.id,
            relation(
              c.id,
              'target',
              power,
              `Filtro ${kind} da ${f.zone} compatibile con la carta chiave (condizioni da verificare)`,
              `Compatible ${kind} filter from ${f.zone} (verify conditions)`,
            ),
          );
        // Only narrow conditions/costs are useful as candidate needs; generic field conditions are too broad.
        if (strong)
          push(
            needs,
            c.id,
            relation(
              hit.id,
              'need',
              power,
              `Risorsa compatibile col filtro ${kind} in ${f.zone} della carta chiave`,
              `Resource matching the anchor’s ${kind} filter in ${f.zone}`,
            ),
          );
      }
    }
    for (const f of q.sends ?? []) {
      if (!knownFilter(f)) continue;
      for (const hit of matching(f))
        if (
          hit.id !== c.id &&
          hasTrait(cue(hit.id), S.deckGraveConsumer) &&
          matchesResource(hit, f, c.id)
        )
          push(
            targets,
            hit.id,
            relation(
              c.id,
              'grave',
              12,
              'Invio selettivo e trigger dal Deck al GY osservati; verifica il timing',
              'Selective send and Deck-to-GY trigger observed; verify timing',
            ),
          );
    }
    if (hasTrait(q, S.reliableDiscard))
      for (const f of q.discards ?? []) {
        if (f.uncertain) continue;
        for (const hit of matching(f))
          if (
            hit.id !== c.id &&
            hasTrait(cue(hit.id), S.discardConsumer) &&
            matchesResource(hit, f, c.id)
          )
            push(
              targets,
              hit.id,
              relation(
                c.id,
                'discard',
                12,
                'Scarto per effetto indicizzato e consumatore di scarto; verifica condizioni',
                'Indexed discard effect and discard consumer; verify conditions',
              ),
            );
      }
  }
  return {
    cards,
    refs,
    byId,
    bySide,
    bySet,
    byNamed,
    families,
    familyNames,
    targets,
    needs,
    roleBuckets,
  };
}
function indexed(
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  refs: readonly ReferenceDeck[],
) {
  let c = caches.get(catalog);
  if (!c) {
    c = new WeakMap();
    caches.set(catalog, c);
  }
  let result = c.get(refs);
  if (!result) {
    result = makeIndex(catalog, profiles, refs);
    c.set(refs, result);
  }
  return result;
}
function directRelations(
  goal: LabCard,
  idx: Index,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): Relation[] {
  const out: Relation[] = [];
  for (const id of cue(goal.id)?.named ?? [])
    if (id !== goal.id && catalog.has(id))
      out.push(
        relation(
          id,
          'named',
          70,
          'Dipendenza nominata nell’effetto della carta chiave',
          'Named dependency in the anchor’s effect',
        ),
      );
  for (const id of idx.byNamed.get(goal.id) ?? [])
    out.push(
      relation(
        id,
        'named',
        75,
        'L’effetto cita positivamente la carta chiave',
        'Effect positively names the anchor',
      ),
    );
  for (const code of goal.setcodes ?? []) {
    const group = idx.bySet.get(code) ?? [];
    if (group.length > 1 && group.length <= 100)
      for (const card of group)
        if (card.id !== goal.id)
          out.push(
            relation(
              card.id,
              'family',
              20,
              `Setcode esatto condiviso 0x${code.toString(16)}`,
              `Shared exact setcode 0x${code.toString(16)}`,
            ),
          );
  }
  for (const f of cue(goal.id)?.families ?? [])
    for (const card of idx.families.get(f) ?? [])
      if (card.id !== goal.id)
        out.push(
          relation(
            card.id,
            'family',
            25,
            `Famiglia ${f} richiesta dall’effetto`,
            `Family ${f} named in effect`,
          ),
        );
  for (const f of idx.familyNames.get(goal.id) ?? []) {
    for (const card of idx.families.get(f) ?? [])
      if (card.id !== goal.id && (cue(card.id)?.families ?? []).includes(f))
        out.push(
          relation(
            card.id,
            'family',
            22,
            `Effetto cita la famiglia ${f}`,
            `Effect names family ${f}`,
          ),
        );
  }
  out.push(...(idx.targets.get(goal.id) ?? []), ...(idx.needs.get(goal.id) ?? []));
  // Last-resort shared ROLE + outcome + exact type, and for monsters full Level/Race/Attribute. Not a combo relationship.
  for (const key of roleBucket(goal, profiles.get(goal.id)))
    for (const other of idx.roleBuckets.get(key) ?? [])
      if (other.id !== goal.id && idx.byId.has(other.id))
        out.push(
          relation(
            other.id,
            'role',
            2,
            'Profilo funzione/tipo simile; confronto esplorativo, non sinergia verificata',
            'Similar role/type profile; exploratory comparison, not verified synergy',
          ),
        );
  // Exploratory only: actual source-list card with comparable body or editor effect category, or literal trait mentions in the anchor's text.
  // Do not infer the mentioned trait is necessarily a positive effect. The reference supplies independently played cards.
  if (!goal.isExtraDeck) {
    const a = ANCHOR_FACTS[goal.id],
      q = cue(goal.id),
      dependent = (q?.named?.length ?? 0) > 0 || (q?.families?.length ?? 0) > 0;
    for (const id of idx.byId.keys()) {
      const other = catalog.get(id);
      if (!other || other.id === goal.id || other.isExtraDeck) continue;
      const b = ANCHOR_FACTS[id];
      if (!a || !b) continue;
      if (isMonster(other) && !dependent) {
        const [, , , races, attrs, levels, normal, tuner, atk] = a;
        if (
          (races.length || attrs.length || levels.length || normal || tuner || atk.length) &&
          (!races.length || races.includes(other.race ?? '')) &&
          (!attrs.length || attrs.includes(other.attribute ?? '')) &&
          (!normal || /^Normal Monster/i.test(other.type)) &&
          (!tuner || /Tuner/i.test(other.type)) &&
          (!levels.length ||
            levels.some(
              ([n, k]) =>
                other.level != null &&
                (k === 'higher'
                  ? other.level >= n
                  : k === 'lower'
                    ? other.level <= n
                    : other.level === n),
            )) &&
          (!atk.length ||
            atk.some(([n, k]) => b[1] != null && (k === 'more' ? b[1] >= n : b[1] <= n)))
        )
          out.push(
            relation(
              id,
              'role',
              3,
              'Tratto letterale del testo (Tipo/Attributo/Livello/stat) presente nella lista; effetto e condizione non risolti',
              'Literal text trait (Type/Attribute/Level/stat) present in reference; effect and condition unresolved',
            ),
          );
      }
      if (dependent) continue;
      if (
        isMonster(goal) &&
        isMonster(other) &&
        !hasTrait(q, S.cannotNormal) &&
        !hasTrait(q, S.summonRestriction) &&
        !/Ritual|Special Summon|Spirit/i.test(goal.type) &&
        goal.level != null &&
        goal.level <= 4 &&
        goal.level === other.level &&
        (goal.race === other.race || goal.attribute === other.attribute) &&
        (!/Tuner/i.test(goal.type) || /Tuner/i.test(other.type)) &&
        (!/^Normal Monster/i.test(goal.type) || /^Normal Monster/i.test(other.type))
      )
        out.push(
          relation(
            id,
            'role',
            2,
            'Corpo di livello e Tipo/Attributo compatibili con una carta realmente giocata; sostituzione esplorativa',
            'Comparable Level and Type/Attribute body to a played card; exploratory substitution',
          ),
        );
      if (
        !isMonster(goal) &&
        !isMonster(other) &&
        goal.type === other.type &&
        a[0] != null &&
        b[0] != null &&
        (a[0] & b[0]) !== 0
      )
        out.push(
          relation(
            id,
            'role',
            2,
            'Categoria effetto MDPro in comune e stessa classe Magia/Trappola; alternativa da verificare',
            'Shared MDPro effect category and same Spell/Trap class; test as an alternative',
          ),
        );
      if (
        !isMonster(goal) &&
        !isMonster(other) &&
        goal.type === other.type &&
        !a[10] &&
        !a[3].length &&
        !a[4].length &&
        !a[5].length &&
        !a[6] &&
        !a[7] &&
        !a[8].length &&
        (a[9] &
          b[9] &
          (1 | 2 | 4 | 8 | 16 | 32 | 64 | 128 | 1024 | 2048 | 8192 | 16384 | 131072 | 524288)) !==
          0
      )
        out.push(
          relation(
            id,
            'role',
            1,
            'Azione letterale del testo in comune con una Magia/Trappola giocata; effetto e condizioni da verificare',
            'Shared literal action in text with a played Spell/Trap; verify effect and conditions',
          ),
        );
    }
  }
  return out;
}
function uniqueRelations(relations: readonly Relation[]): Map<number, Relation[]> {
  const m = new Map<number, Relation[]>();
  for (const r of relations) {
    const a = m.get(r.card) ?? [];
    if (!a.some((x) => x.kind === r.kind && x.it === r.it)) a.push(r);
    m.set(r.card, a);
  }
  for (const a of m.values())
    a.sort(
      (x, y) => y.weight - x.weight || x.kind.localeCompare(y.kind) || x.it.localeCompare(y.it),
    );
  return m;
}
function candidatesFor(rel: Map<number, Relation[]>) {
  return [...rel.entries()]
    .sort((a, b) => b[1][0].weight - a[1][0].weight || a[0] - b[0])
    .slice(0, 16)
    .map(([id, a]) => ({
      id,
      reasons: a.slice(0, 3).map((x) => x.it),
      englishReasons: a.slice(0, 3).map((x) => x.en),
    }));
}
function markers(
  deck: LabDeck,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  rel?: Map<number, Relation[]>,
  anchor?: number,
) {
  const a = [...new Set(deck.main)].filter(
    (id) =>
      id === anchor ||
      profiles.get(id)?.roles.includes('starter') ||
      rel?.get(id)?.some((r) => r.kind === 'target' && r.weight >= 18),
  );
  return a.slice(0, 20);
}
function extraCompatibility(
  goal: LabCard,
  r: RefInfo,
  rankRoutes: ReturnType<typeof rankUpRoutes>,
): { it: string; en: string; weight: number } | null {
  if (!goal.isExtraDeck) return null;
  const rank = rankRoutes.find(
    (x) => r.ids.has(x.spell.id) && x.targets.some((c) => r.ref.extra.includes(c.id)),
  );
  if (rank)
    return {
      it: 'Magia Rank-Up e ponte compatibile presenti nella lista; verifica rango/materiali e condizioni.',
      en: 'Rank-Up Spell and compatible bridge in reference; verify rank/materials and activation conditions.',
      weight: 14,
    };
  const req = summonRequirement(goal),
    nr = nativeRecipe(goal);
  if (req?.exact) {
    const possible = r.main.filter(
      (c) =>
        isMonster(c) &&
        c.level === req.level &&
        (!req.race || c.race === req.race) &&
        (!req.attribute || c.attribute === req.attribute),
    );
    const bridge = r.extra.some((c) => {
      const s = summonRequirement(c);
      return s?.exact && s.level === req.level && s.count >= req.count;
    });
    if (bridge && possible.length >= req.count)
      return {
        it: 'La lista usa un Xyz con materiali compatibili e possiede copie fisiche del livello richiesto. Evocazione concreta non modellata.',
        en: 'Reference uses a compatible Xyz and contains physical copies of the required level. Actual summons are not modeled.',
        weight: 10,
      };
  }
  if (nr?.kind === 'synchro' && goal.level) {
    const bridge = r.extra.some((c) => c.level === goal.level && /Synchro/i.test(c.type));
    if (bridge && matchSynchro(nr, goal.level, r.main))
      return {
        it: 'Livello/Tuner e non-Tuner stampati compatibili tra copie del Main; la lista gioca già un Synchro dello stesso livello. Verifica accesso in campo.',
        en: 'Printed Level/Tuner and non-Tuner copies in Main match; reference uses a same-Level Synchro. Field access requires verification.',
        weight: 10,
      };
  }
  if (nr?.kind === 'fusion') {
    const physical = matchFusion(nr.slots, [...r.main, ...r.extra]);
    const spell = r.main.some((c) => c.id === 24094653 || c.id === 45906428 || c.id === 37630732);
    if (physical && spell)
      return {
        it: 'Materiali stampati distinti e magia Fusione presenti, metodo di Evocazione e accesso reale non risolti.',
        en: 'Distinct printed materials and a Fusion Spell are present; summon method and actual access are unresolved.',
        weight: 12,
      };
  }
  return null;
}
function swapAnchor(
  goal: LabCard,
  info: RefInfo,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  rel: Map<number, Relation[]>,
): { deck: LabDeck; cut: number | null } | null {
  let d = cloneDeck(info.ref);
  const section = goal.isExtraDeck ? 'extra' : 'main';
  // Side-only reference cards can be moved without increasing the physical copy count.
  const sideIndex = d.side.indexOf(goal.id);
  if (sideIndex >= 0) d.side.splice(sideIndex, 1);
  if (section === 'extra' && d.extra.length < 15) {
    const n = editDeck(d, section, goal.id, null, catalog);
    if (n && !deckErrors(n, catalog).length) return { deck: n, cut: null };
  }
  if (section === 'main' && d.main.length < 40) return null;
  // Substitute an existing card of the same coarse category, never remove an explicitly named dependency or a supporting card.
  const pool = [...new Set(d[section])]
    .map((id) => catalog.get(id)!)
    .filter(
      (c) =>
        c &&
        c.id !== goal.id &&
        !info.referenced.has(c.id) &&
        (!rel.get(c.id)?.some((x) => x.weight >= 7) ||
          ((info.counts.get(c.id) ?? 0) > 2 && !rel.get(c.id)?.some((x) => x.weight >= 20))),
    );
  const category = (c: LabCard) =>
    isMonster(c) ? 'monster' : /spell card/i.test(c.type) ? 'spell' : 'trap';
  const role = profiles.get(goal.id)?.roles ?? [];
  const option = pool
    .filter((c) => category(c) === category(goal))
    .sort((a, b) => {
      const score = (c: LabCard) =>
        Number(c.type === goal.type) * 16 +
        Number(c.level === goal.level) * 7 +
        Number(c.race === goal.race) * 3 +
        Number(c.attribute === goal.attribute) * 3 +
        Number((profiles.get(c.id)?.roles ?? []).some((x) => role.includes(x))) * 5 +
        Number((info.counts.get(c.id) ?? 0) > 1) * 4 -
        Number(profiles.get(c.id)?.roles.includes('starter')) * 15 -
        Number(profiles.get(c.id)?.roles.includes('engine_piece')) * 4;
      return score(b) - score(a) || a.id - b.id;
    });
  for (const c of option) {
    const i = d[section].indexOf(c.id);
    const base = cloneDeck(d);
    base[section].splice(i, 1);
    const next = editDeck(base, section, goal.id, null, catalog);
    if (next && !deckErrors(next, catalog).length) return { deck: next, cut: c.id };
  }
  if (
    section === 'main' &&
    d.main.length < 60 &&
    (info.side.has(goal.id) ||
      [...rel].some(([id, a]) => info.ids.has(id) && a.some((x) => x.weight >= 18)))
  ) {
    const next = editDeck(d, 'main', goal.id, null, catalog);
    if (next && !deckErrors(next, catalog).length) return { deck: next, cut: null };
  }
  return null;
}
/** Build a genuine shared-family core when the corpus has no better anchored reference.
 * Only family cards, positively related providers and exact typed resources; no arbitrary staples.
 */
function familyCore(
  goal: LabCard,
  idx: Index,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  rel: Map<number, Relation[]>,
): AnchorPlan | null {
  const groups: { label: string; cards: LabCard[] }[] = [];
  for (const code of goal.setcodes ?? []) {
    const g = idx.bySet.get(code) ?? [];
    if (g.length >= 10 && g.length <= 100)
      groups.push({ label: `0x${code.toString(16)}`, cards: g });
  }
  for (const f of cue(goal.id)?.families ?? []) {
    const g = idx.families.get(f) ?? [];
    if (g.length >= 10 && g.length <= 100) groups.push({ label: f, cards: g });
  }
  for (const g of groups.sort(
    (a, b) => b.cards.length - a.cards.length || a.label.localeCompare(b.label),
  )) {
    const family = new Set(g.cards.map((c) => c.id)),
      main = g.cards.filter((c) => !c.isExtraDeck && isMonster(c)),
      spells = g.cards.filter((c) => !c.isExtraDeck && !isMonster(c));
    // The actual family must provide the majority of the engine, not merely a name.
    if (
      main.length < 6 ||
      main.filter((c) => (c.level ?? 99) <= 4 && !hasTrait(cue(c.id), S.cannotNormal)).length < 4 ||
      main.length + spells.length < 10
    )
      continue;
    const support = new Map<number, LabCard>();
    for (const member of g.cards)
      for (const r of idx.targets.get(member.id) ?? [])
        if (r.weight >= 18) {
          const c = catalog.get(r.card);
          if (c && !c.isExtraDeck && !isMonster(c)) support.set(c.id, c);
        }
    for (const [id, a] of rel)
      if (
        a.some(
          (r) =>
            r.kind === 'named' || r.kind === 'family' || (r.kind === 'target' && r.weight >= 18),
        )
      ) {
        const c = catalog.get(id);
        if (c && !c.isExtraDeck) support.set(id, c);
      }
    const universe = new Map([...g.cards, ...support.values(), goal].map((c) => [c.id, c]));
    const score = (c: LabCard) => {
      const p = profiles.get(c.id),
        q = cue(c.id),
        a = rel.get(c.id) ?? [];
      return (
        (family.has(c.id) ? 30 : 0) +
        (a[0]?.weight ?? 0) +
        Number(p?.roles.includes('starter')) * 22 +
        Number(p?.roles.includes('extender')) * 12 +
        Number(p?.roles.includes('boardbreaker')) * 4 +
        Number(p?.roles.includes('garnet')) * -15 +
        Number(
          (q?.gates ?? []).some(
            (f) =>
              knownFilter(f) && g.cards.some((x) => x.id !== c.id && matchesResource(x, f, c.id)),
          ),
        ) *
          12 +
        Number(isMonster(c) && (c.level ?? 99) <= 4 && !hasTrait(q, S.cannotNormal)) * 10
      );
    };
    const options = [...universe.values()]
      .filter(
        (c) =>
          !c.isExtraDeck &&
          (cue(c.id)?.named ?? []).every(
            (id) => id === goal.id || universe.has(id) || !catalog.has(id),
          ),
      )
      .sort((a, b) => score(b) - score(a) || a.id - b.id);
    let d = EMPTY_DECK();
    let failed = false;
    const add = (c: LabCard, n: number) => {
      for (let k = 0; k < n && d.main.length < 40; k++) {
        const next = editDeck(d, 'main', c.id, null, catalog);
        if (!next) break;
        d = next;
      }
    };
    if (goal.isExtraDeck) {
      const n = editDeck(d, 'extra', goal.id, null, catalog);
      if (!n) continue;
      d = n;
    } else
      add(
        goal,
        Math.min(
          goal.max,
          isMonster(goal) && (goal.level ?? 0) >= 5 && !hasTrait(cue(goal.id), S.selfSpecial)
            ? 1
            : 2,
        ),
      );
    const low = (c: LabCard) => (c.level ?? 99) <= 4 && !hasTrait(cue(c.id), S.cannotNormal),
      countMon = () => d.main.filter((id) => isMonster(catalog.get(id)!)).length;
    for (const card of options.filter(isMonster)) {
      if (countMon() >= 22) break;
      if (card.id === goal.id) continue;
      // Avoid loading multiple copies of a boss that requires a separate route; prefer actual normal bodies and extenders.
      const cap = Math.min(
        card.max,
        low(card) || hasTrait(cue(card.id), S.selfSpecial) ? 3 : 1,
        22 - countMon(),
      );
      add(card, cap);
    }
    for (const card of options.filter((c) => !isMonster(c))) {
      if (d.main.length === 40) break;
      if (card.id === goal.id) continue;
      add(card, Math.min(card.max, 2));
    }
    // Complete from already-selected family evidence only, not a bucket of generic staples.
    for (const card of options.filter((c) => family.has(c.id))) {
      if (d.main.length === 40) break;
      if (card.id === goal.id) continue;
      if (isMonster(card) && countMon() >= 26) continue;
      if (isMonster(card) && !low(card) && !hasTrait(cue(card.id), S.selfSpecial)) continue;
      add(card, 1);
    }
    if (
      d.main.length !== 40 ||
      countMon() < 12 ||
      countMon() > 28 ||
      d.main.filter((id) => family.has(id)).length < 24 ||
      deckErrors(d, catalog).length
    )
      continue;
    const bodies = d.main.map((id) => catalog.get(id)!);
    const material = (c: LabCard) => {
      const req = summonRequirement(c),
        nr = nativeRecipe(c);
      if (req?.exact)
        return (
          bodies.filter(
            (b) =>
              isMonster(b) &&
              b.level === req.level &&
              (!req.attribute || b.attribute === req.attribute) &&
              (!req.race || b.race === req.race),
          ).length >= req.count
        );
      if (nr?.kind === 'synchro' && c.level) return !!matchSynchro(nr, c.level, bodies);
      if (nr?.kind === 'fusion')
        return (
          d.main.some((id) => [24094653, 45906428, 37630732].includes(id)) &&
          !!matchFusion(nr.slots, bodies)
        );
      return false;
    };
    if (goal.isExtraDeck && !material(goal)) continue;
    for (const card of g.cards
      .filter((c) => c.isExtraDeck && c.id !== goal.id && material(c))
      .sort((a, b) => score(b) - score(a) || a.id - b.id)) {
      if (d.extra.length === 15) break;
      const next = editDeck(d, 'extra', card.id, null, catalog);
      if (next) d = next;
    }
    if (deckErrors(d, catalog).length) continue;
    return {
      kind: 'exploratory',
      deck: d,
      markers: markers(d, profiles, rel, goal.id),
      notes: [
        `Core nuovo costruito dalla famiglia positiva ${g.label}: ${d.main.filter((id) => family.has(id)).length}/40 carte Main con evidenza di famiglia; il resto ha relazioni nominative o filtri selettivi.`,
        `Il nucleo privilegia starter, estensioni, corpi evocabili Normalmente e carte con risorse compatibili; le procedure e le dipendenze devono essere confermate in duello.`,
        `Ipotesi di costruzione, non lista di torneo né combo dimostrata.`,
      ],
      englishNotes: [
        `New core from positive family ${g.label}: ${d.main.filter((id) => family.has(id)).length}/40 Main cards with family evidence; remaining cards have named or selective filter links.`,
        `Core favors starters, extenders, normal-summonable bodies and compatible resources; procedures and dependencies need engine confirmation.`,
        `Construction hypothesis, not a tournament list or a demonstrated combo.`,
      ],
      candidates: candidatesFor(rel),
      accessClaim: 'not-modeled',
    };
  }
  return null;
}
function tributeCore(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): AnchorPlan | null {
  if (
    goal.isExtraDeck ||
    !isMonster(goal) ||
    !goal.level ||
    goal.level < 5 ||
    /Ritual|Spirit|Special Summon|Gemini/i.test(goal.type) ||
    hasTrait(cue(goal.id), S.cannotNormal) ||
    hasTrait(cue(goal.id), S.summonRestriction) ||
    cue(goal.id)?.named?.length ||
    cue(goal.id)?.families?.length
  )
    return null;
  let d = EMPTY_DECK();
  const count = Math.min(2, goal.max);
  const core: readonly [number, number][] = [
    [goal.id, count],
    [9126351, 3],
    [12538374, 3],
    [1357146, 2],
    [46239604, 2],
    [19665973, 3],
    [15341821, 1],
    [44330098, 1],
    [98777036, 2],
    [68005187, 3],
    [98045062, 3],
    [31036355, 2],
    [24874630, 2],
    [81439173, 1],
    [53129443, 1],
    [54447022, 1],
    [14087893, 1],
  ];
  for (const [id, n] of core) {
    for (let i = 0; i < n; i++) {
      const next = editDeck(d, 'main', id, null, catalog);
      if (!next) return null;
      d = next;
    }
  }
  for (const id of [9748752, 73125233, 4929256, 77585513, 47297616].filter((id) => id !== goal.id))
    for (let i = 0; i < 3 && d.main.length < 40; i++) {
      const next = editDeck(d, 'main', id, null, catalog);
      if (next) d = next;
    }
  if (deckErrors(d, catalog).length) return null;
  return {
    kind: 'exploratory',
    deck: d,
    markers: [9126351, 12538374, 19665973, 68005187, 24874630],
    notes: [
      'Core Tributo Frog: Swap/Treeborn/Ronintoadin e Battle Fader generano corpi; Fiend’s Sanctuary produce una pedina, Soul Exchange consente un tributo avversario. Evocazione Normale della carta chiave richiede tributi in base al Livello.',
      'Nessun supporto specifico al suo effetto accertato: test di un corpo Tributo dentro un motore indipendente, non una combo garantita. Treeborn richiede assenza di Magie/Trappole controllate.',
    ],
    englishNotes: [
      'Frog Tribute core: Swap/Treeborn/Ronintoadin and Battle Fader produce bodies; Fiend’s Sanctuary creates a Token, Soul Exchange allows an opposing tribute. Normal summoning the anchor requires the tributes for its Level.',
      'No verified dedicated effect support: exploratory Tribute body in an independent engine, not a guaranteed combo. Treeborn requires no controlled Spells/Traps.',
    ],
    candidates: [
      { id: 9126351, reasons: ['Prepara il GY Frog'], englishReasons: ['Setup Frog GY'] },
      {
        id: 68005187,
        reasons: ['Supporto reale Evocazione Tributo'],
        englishReasons: ['Actual Tribute Summon support'],
      },
    ],
    accessClaim: 'not-modeled',
  };
}
function familyModule(
  goal: LabCard,
  idx: Index,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  resolve: (c: LabCard) => AnchorPlan,
): AnchorPlan | null {
  if (goal.isExtraDeck) return null;
  const f = cue(goal.id),
    groups = [
      ...(goal.setcodes ?? []).map((code) => ({
        label: `0x${code.toString(16)}`,
        cards: idx.bySet.get(code) ?? [],
        positive: false,
      })),
      ...(f?.families ?? []).map((name) => ({
        label: name,
        cards: idx.cards.filter((c) => familyMatches(c, name)),
        positive: true,
      })),
    ].filter((g) => g.cards.length >= 2 && g.cards.length <= 180);
  for (const g of groups) {
    const ids = new Set(g.cards.map((c) => c.id)),
      parts = g.cards
        .filter((c) => c.id !== goal.id && !c.isExtraDeck)
        .sort(
          (a, b) =>
            Number(profiles.get(b.id)?.roles.includes('starter')) -
              Number(profiles.get(a.id)?.roles.includes('starter')) || a.id - b.id,
        )
        .slice(0, 12);
    const attempts: { deck: LabDeck; name: string }[] = idx.refs
      .filter(
        (r) =>
          r.main.filter((c) => ids.has(c.id)).length >= 4 ||
          (g.positive && r.extra.filter((c) => ids.has(c.id)).length >= 2),
      )
      .slice(0, 3)
      .map((r) => ({ deck: r.ref, name: r.ref.name }));
    for (const p of parts) {
      const plan = resolve(p);
      if (plan.deck && plan.deck.main.filter((id) => ids.has(id)).length >= 4)
        attempts.push({ deck: plan.deck, name: p.name });
      if (attempts.length >= 5) break;
    }
    for (const attempt of attempts) {
      let d = cloneDeck(attempt.deck);
      if (d.main.includes(goal.id)) continue;
      const side = d.side.indexOf(goal.id);
      if (side >= 0) d.side.splice(side, 1);
      const n = editDeck(d, 'main', goal.id, null, catalog);
      if (!n || deckErrors(n, catalog).length) continue;
      const members = [
        ...new Set([...n.main, ...n.extra].filter((id) => id !== goal.id && ids.has(id))),
      ];
      if (members.length < 2) continue;
      return {
        kind: 'exploratory',
        deck: n,
        markers: markers(n, profiles, undefined, goal.id),
        referenceName: attempt.name,
        notes: [
          `Modulo ${g.label} realmente presente: ${members
            .slice(0, 5)
            .map((id) => catalog.get(id)?.name)
            .join(
              ', ',
            )}. Inserita la carta chiave senza eliminare risorse del nucleo; ${n.main.length} carte.`,
          `Famiglia citata o setcode esatto, non prova dell'effetto né di una combo. Verifica nel motore.`,
        ],
        englishNotes: [
          `Module ${g.label} actually present: ${members
            .slice(0, 5)
            .map((id) => catalog.get(id)?.name)
            .join(
              ', ',
            )}. Anchor inserted without removing engine resources; ${n.main.length} cards.`,
          `Named family or exact setcode, not proof of effect or combo. Verify in engine.`,
        ],
        candidates: members.slice(0, 8).map((id) => ({
          id,
          reasons: ['Famiglia presente nel modulo'],
          englishReasons: ['Family member present in module'],
        })),
        accessClaim: 'not-modeled',
      };
    }
  }
  return null;
}
export function planAnchor(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  references: readonly ReferenceDeck[],
  depth = 0,
): AnchorPlan {
  const unsupported = (candidates: AnchorCandidate[], it: string, en: string): AnchorPlan => ({
    kind: 'unsupported',
    deck: null,
    markers: [],
    candidates,
    notes: [it, 'Nessuna lista di 40 carte inventata: esamina i candidati e completa manualmente.'],
    englishNotes: [en, 'No invented 40-card list: inspect candidates and finish manually.'],
    accessClaim: 'not-modeled',
  });
  const known = catalog.get(goal.id);
  if (!known)
    return unsupported(
      [],
      'Carta non legale nel catalogo HAT attivo.',
      'Card is outside the active HAT catalog.',
    );
  goal = known;
  const special =
    rank4Blueprint(goal, catalog) ??
    directRank4Blueprint(goal, catalog) ??
    nativeBlueprint(goal, catalog);
  if (special)
    return {
      kind: 'specialized',
      deck: cloneDeck(special.deck),
      markers: (nativeMarkers(special.deck).length
        ? nativeMarkers(special.deck)
        : [65367484, 25259669, 18063928, 94656263, 423585, 45950291]
      ).filter((id) => special.deck.main.includes(id)),
      notes: special.notes,
      englishNotes: special.englishNotes,
      candidates: [],
      accessClaim: 'specialized-model',
    };
  const bujin = bujinBlueprint(goal, catalog);
  if (bujin)
    return {
      kind: 'specialized',
      deck: cloneDeck(bujin),
      markers: BUJIN_MARKERS.filter((id) => bujin.main.includes(id)),
      notes: ['Prototipo Bujin ciclo e recupero; marker Yamato/Tenki.'],
      englishNotes: ['Bujin cycle and recovery prototype; Yamato/Tenki markers.'],
      candidates: [],
      accessClaim: 'specialized-model',
    };
  if (
    [DARK_MAGICIAN, 98502113, 75380687, 1784686, 99789342, 2314238, 73752131, 63391643].includes(
      goal.id,
    )
  ) {
    const deck = dmDeck(catalog);
    if (deck)
      return {
        kind: 'evidence',
        deck,
        markers: DM_MARKERS.filter((id) => deck.main.includes(id)),
        notes: DARK_NOTES,
        englishNotes: DARK_EN,
        candidates: dmCandidates(),
        accessClaim: 'not-modeled',
      };
  }
  const resourcePlan = resourceRoutePlans(goal, catalog, profiles, references)[0];
  if (resourcePlan) return resourcePlan;
  const ef = SUMMON_ROUTE_FACTS[goal.id];
  const fieldIdentity =
    /Spell Card/i.test(goal.type) &&
    (PERMANENT_NAMES[goal.id] || Object.values(PERMANENT_NAMES).includes(goal.name));
  if (ef?.namedFieldCost || ef?.namedTribute || fieldIdentity) {
    const supported = independentAnchorFallback(goal, catalog, profiles);
    if (
      supported?.deck &&
      namedGoalInventory(goal, supported.deck, catalog) &&
      !deckErrors(supported.deck, catalog).length
    )
      return supported;
  }
  const idx = indexed(catalog, profiles, references);
  const rel = uniqueRelations(directRelations(goal, idx, catalog, profiles)),
    candidates = candidatesFor(rel);
  const direct = (idx.byId.get(goal.id) ?? [])
    .map((i) => idx.refs[i])
    .filter(
      (r) =>
        (goal.isExtraDeck ? r.ref.extra : r.ref.main).includes(goal.id) &&
        namedGoalInventory(goal, r.ref, catalog),
    )
    .sort(
      (a, b) =>
        (b.counts.get(goal.id) ?? 0) - (a.counts.get(goal.id) ?? 0) ||
        Math.abs(a.main.length - 40) - Math.abs(b.main.length - 40) ||
        a.ref.id.localeCompare(b.ref.id),
    )[0];
  if (direct) {
    const d = cloneDeck(direct.ref);
    return {
      kind: 'reference',
      deck: d,
      markers: markers(d, profiles, rel, goal.id),
      referenceName: direct.ref.name,
      notes: [
        'Lista di riferimento HAT che contiene già la carta nella sezione corretta. Nessuna modifica applicata.',
        'Co-presenza osservata, non prova dell’efficacia o della combo.',
      ],
      englishNotes: [
        'HAT reference list already containing the card in the correct section. No changes applied.',
        'Observed co-presence, not proof of effectiveness or combo.',
      ],
      candidates,
      accessClaim: 'not-modeled',
    };
  }
  const scores = new Map<
    number,
    {
      score: number;
      named: number;
      family: number;
      target: number;
      need: number;
      role: number;
      side: boolean;
      extra?: ReturnType<typeof extraCompatibility>;
    }
  >();
  const get = (i: number) => {
    let row = scores.get(i);
    if (!row) {
      row = { score: 0, named: 0, family: 0, target: 0, need: 0, role: 0, side: false };
      scores.set(i, row);
    }
    return row;
  };
  for (const [id, a] of rel) {
    const best = a[0];
    for (const i of idx.byId.get(id) ?? []) {
      const s = get(i);
      s.score += best.weight;
      s[
        best.kind === 'named'
          ? 'named'
          : best.kind === 'family'
            ? 'family'
            : best.kind === 'target' || best.kind === 'grave' || best.kind === 'discard'
              ? 'target'
              : best.kind === 'need'
                ? 'need'
                : 'role'
      ]++;
    }
  }
  for (const i of idx.bySide.get(goal.id) ?? []) {
    const s = get(i);
    s.side = true;
    s.score += 15;
  }
  if (goal.isExtraDeck) {
    const routes = rankUpRoutes(goal, catalog);
    for (let i = 0; i < idx.refs.length; i++) {
      const extra = extraCompatibility(goal, idx.refs[i], routes);
      if (extra) {
        const s = get(i);
        s.extra = extra;
        s.score += extra.weight;
      }
    }
  }
  const eligible = [...scores.entries()]
    .filter(
      ([, s]) =>
        s.named > 0 ||
        s.family >= 1 ||
        s.target > 0 ||
        s.need > 0 ||
        s.role > 0 ||
        s.side ||
        s.extra,
    )
    .sort((a, b) => {
      // Avoid a pile of broad matches outranking a real named/material relationship.
      const rank = (s: (typeof a)[1]) =>
        (s.named > 0 ? 10000 : 0) +
        (s.family >= 2 ? 5000 : 0) +
        (s.extra ? 3000 : 0) +
        (s.target >= 2 ? 2000 : 0) +
        (s.need >= 2 ? 1000 : 0) +
        (s.side ? 500 : 0) +
        Math.min(s.score, 400);
      return rank(b[1]) - rank(a[1]) || idx.refs[a[0]].ref.id.localeCompare(idx.refs[b[0]].ref.id);
    })
    .slice(0, 25);
  let attemptedCore = false;
  for (const [i, s] of eligible) {
    const r = idx.refs[i];
    const changed = swapAnchor(goal, r, catalog, profiles, rel);
    if (!changed || !namedGoalInventory(goal, changed.deck, catalog)) continue;
    const evidence =
      (!goal.isExtraDeck || !!s.extra) &&
      (s.named > 0 || s.family >= 2 || (s.target >= 2 && s.need >= 1));
    if (!evidence && !attemptedCore) {
      attemptedCore = true;
      const core =
        familyCore(goal, idx, catalog, profiles, rel) ?? tributeCore(goal, catalog, profiles);
      if (core?.deck && namedGoalInventory(goal, core.deck, catalog)) return core;
    }
    const label = changed.cut ? catalog.get(changed.cut)?.name : null;
    const links = [...rel.entries()]
      .filter(([id]) => r.ids.has(id))
      .sort((a, b) => b[1][0].weight - a[1][0].weight || a[0] - b[0])
      .slice(0, 4);
    const details = links
        .filter(([id]) => id !== changed.cut)
        .map(([id, a]) => `${catalog.get(id)?.name}: ${a[0].it}.`),
      detailsEn = links
        .filter(([id]) => id !== changed.cut)
        .map(([id, a]) => `${catalog.get(id)?.name}: ${a[0].en}.`);
    return {
      kind: evidence ? 'evidence' : 'exploratory',
      deck: changed.deck,
      markers: markers(changed.deck, profiles, rel, goal.id),
      referenceName: r.ref.name,
      notes: [
        `Variante separata della lista HAT ${r.ref.name}: ${label ? 'sostituito ' + label : 'slot disponibile / una carta aggiunta'} con ${goal.name}.`,
        ...details,
        ...(s.extra
          ? [s.extra.it]
          : goal.isExtraDeck
            ? [
                'Nessuna procedura di Evocazione concreta risolta: lo slot Extra è solo un’ipotesi da studiare.',
              ]
            : []),
        ...(s.side ? ['Carta già osservata nel Side della lista sorgente.'] : []),
        evidence
          ? 'Risorse nominative/famiglia o filtri correlati osservati; accesso e resa da testare.'
          : 'Solo compatibilità strutturale, ruolo o Side osservato: ipotesi esplorativa, non combo né motore ottimizzato.',
      ],
      englishNotes: [
        `Separate variant of HAT list ${r.ref.name}: ${label ? 'replaced ' + label : 'available slot / one card added'} with ${goal.name}.`,
        ...detailsEn,
        ...(s.extra
          ? [s.extra.en]
          : goal.isExtraDeck
            ? ['No concrete summon procedure resolved: Extra slot is only a hypothesis to study.']
            : []),
        ...(s.side ? ['Card already observed in source list Side.'] : []),
        evidence
          ? 'Named/family or related filter resources observed; assess access and performance.'
          : 'Structural fit, role or observed Side only: exploratory hypothesis, not a combo or optimized engine.',
      ],
      candidates,
      accessClaim: 'not-modeled',
    };
  }
  if (!attemptedCore) {
    const core =
      familyCore(goal, idx, catalog, profiles, rel) ?? tributeCore(goal, catalog, profiles);
    if (core?.deck && namedGoalInventory(goal, core.deck, catalog)) return core;
  }
  const independent = independentAnchorFallback(goal, catalog, profiles);
  if (independent?.deck && namedGoalInventory(goal, independent.deck, catalog)) return independent;
  if (depth === 0) {
    const resolve = (c: LabCard) => planAnchor(c, catalog, profiles, references, 1);
    const named =
      namedAnchorFallback(goal, catalog, profiles, resolve) ??
      familyModule(goal, idx, catalog, profiles, resolve);
    if (named?.deck && namedGoalInventory(goal, named.deck, catalog)) return named;
  }
  const facts = ANCHOR_FACTS[goal.id],
    req = summonRequirement(goal),
    nr = nativeRecipe(goal),
    suggestions = [...candidates];
  const suggest = (id: number, it: string, en: string) => {
    if (
      id !== goal.id &&
      catalog.has(id) &&
      !suggestions.some((c) => c.id === id) &&
      suggestions.length < 20
    )
      suggestions.push({ id, reasons: [it], englishReasons: [en] });
  };
  for (const id of facts?.[11] ?? [])
    suggest(
      id,
      'Nome citato letteralmente; condizione non risolta',
      'Literal named card; condition unresolved',
    );
  if (nr?.kind === 'fusion')
    for (const s of nr.slots)
      if (s.key === 'code')
        suggest(
          Number(s.value),
          'Materiale nominato della ricetta: non è una linea di Evocazione',
          'Named recipe material: not a summon line',
        );
  if (nr?.kind === 'synchro')
    for (const c of idx.cards
      .filter(
        (x) =>
          !x.isExtraDeck &&
          /Tuner/i.test(x.type) &&
          x.level != null &&
          goal.level != null &&
          x.level < goal.level &&
          materialMatches(x, nr.tuner),
      )
      .slice(0, 6))
      suggest(
        c.id,
        'Tuner con filtro stampato compatibile; campo e somma ancora da risolvere',
        'Tuner matching printed filter; field and level sum unresolved',
      );
  if (req?.exact)
    for (const c of idx.cards
      .filter(
        (x) =>
          !x.isExtraDeck &&
          isMonster(x) &&
          x.level === req.level &&
          (!req.race || x.race === req.race) &&
          (!req.attribute || x.attribute === req.attribute),
      )
      .slice(0, 6))
      suggest(
        c.id,
        'Livello/Tipo/Attributo di materiale compatibili; Evocazione non risolta',
        'Matching material Level/Type/Attribute; summon unresolved',
      );
  if (goal.isExtraDeck) {
    for (const route of rankUpRoutes(goal, catalog).slice(0, 3)) {
      suggest(
        route.spell.id,
        'Rank-Up compatibile per predicato; accesso e condizioni da verificare',
        'Rank-Up compatible by predicate; access and conditions unresolved',
      );
      for (const c of route.targets.slice(0, 2))
        suggest(
          c.id,
          'Possibile ponte Rank-Up: verificare accesso ai materiali',
          'Potential Rank-Up bridge: material access unresolved',
        );
    }
    if (req?.exact)
      return unsupported(
        suggestions,
        `Ricetta Xyz ${req.count}× Lv${req.level} indicizzata, ma nessun motore e slot Extra compatibile è stato risolto.`,
        `Indexed Xyz recipe ${req.count}× Level ${req.level}, but no compatible engine and Extra slot were resolved.`,
      );
    if (nr)
      return unsupported(
        suggestions,
        'Ricetta stampata indicizzata, ma accesso ai materiali / metodo di Evocazione o slot Extra non risolti.',
        'Printed recipe indexed, but material access / summon method or Extra slot unresolved.',
      );
    return unsupported(
      suggestions,
      'Procedura Extra complessa o non indicizzata: nessuna via di Evocazione verificabile nel modello attuale.',
      'Complex or unindexed Extra procedure: no verifiable summon route in current model.',
    );
  }
  if (facts?.[11].length || cue(goal.id)?.named?.length || cue(goal.id)?.families?.length)
    return unsupported(
      suggestions,
      'Dipendenza nominata o di famiglia osservata, ma motore compatibile / risorse richieste insufficienti nel modello attuale.',
      'Observed named/family dependency, but compatible engine / required resources insufficient in current model.',
    );
  return unsupported(
    suggestions,
    'Condizione, ruolo o risorse di attivazione non sufficientemente risolti: nessun motore indipendente con collegamento difendibile.',
    'Condition, role or activation resources insufficiently resolved: no independent engine with a defensible link.',
  );
}
