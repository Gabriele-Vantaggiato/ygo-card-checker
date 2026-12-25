import type { LabCard, LabDeck } from './deck.models';
import type { SemanticCardProfile } from '../../models/semantic-card.model';
import type { AnchorPlan } from './anchor-planner';
import { ANCHOR_FACTS } from './anchor-facts.generated';
import { bag, deckErrors, editDeck, EMPTY_DECK, cloneDeck } from './deck-rules';
import { nativeBlueprint, nativeMarkers } from './native-planner';
import { nativeRecipe, matchFusion, matchSynchro, materialMatches } from './native-recipes';
import { rankUpRoutes } from './rank-up';
import { summonRequirement } from './summon-requirements';
import { SUPPORT_INDEX } from './support-index.generated';
import { hasTrait, SupportTrait as S, isMonster } from './support-model';
const BURN: readonly [number, number][] = [
  [24068492, 3],
  [27053506, 3],
  [29843091, 2],
  [91623717, 2],
  [98444741, 3],
  [30461781, 3],
  [83968380, 3],
  [37576645, 3],
  [36361633, 3],
  [12607053, 3],
  [62279055, 3],
  [8842266, 3],
  [69579761, 3],
  [31305911, 3],
];
const HEAL: readonly [number, number][] = [
  [64752646, 3],
  [87102774, 3],
  [22567609, 3],
  [31305911, 3],
  [35346968, 3],
  [84257640, 3],
  [8842266, 3],
  [43250041, 3],
  [53046408, 3],
  [83968380, 2],
  [30461781, 3],
  [12607053, 3],
  [36361633, 2],
  [70368879, 3],
];
const EQUIP: readonly [number, number][] = [
  [84430950, 3],
  [22609617, 3],
  [73431236, 3],
  [93013676, 3],
  [52105192, 3],
  [40619825, 3],
  [83746708, 3],
  [56747793, 3],
  [20188127, 3],
  [61127349, 3],
  [95638658, 3],
  [21900719, 3],
  [23562407, 3],
  [32807846, 1],
];
function makePack(
  p: readonly [number, number][],
  catalog: ReadonlyMap<number, LabCard>,
): LabDeck | null {
  let d = EMPTY_DECK();
  for (const [id, n] of p)
    for (let i = 0; i < n; i++) {
      const c = catalog.get(id);
      if (!c) return null;
      const res = editDeck(d, c.isExtraDeck ? 'extra' : 'main', id, null, catalog);
      if (!res) return null;
      d = res;
    }
  return deckErrors(d, catalog).length ? null : d;
}
function result(
  d: LabDeck,
  goal: LabCard,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  it: string[],
  en: string[],
  support: readonly number[],
): AnchorPlan {
  return {
    kind: 'exploratory',
    deck: d,
    markers: [...new Set(d.main)]
      .filter(
        (id) =>
          id === goal.id || support.includes(id) || profiles.get(id)?.roles.includes('starter'),
      )
      .slice(0, 20),
    notes: it,
    englishNotes: en,
    candidates: support
      .filter((id) => id !== goal.id)
      .map((id) => ({
        id,
        reasons: ['Risorsa reale del modulo indipendente'],
        englishReasons: ['Actual resource in independent module'],
      })),
    accessClaim: 'not-modeled',
  };
}
// All specified materials must remain present with real copy counts. Replace only a redundant copy in the shared base, preserving essential outlets.
function insert(
  d: LabDeck,
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  required: ReadonlyMap<number, number> = new Map(),
  protectedIds: ReadonlySet<number> = new Set(),
  allowDifferentMain = false,
): LabDeck | null {
  if ((goal.isExtraDeck ? d.extra : d.main).includes(goal.id)) return cloneDeck(d);
  const section = goal.isExtraDeck ? 'extra' : 'main';
  const base = cloneDeck(d);
  const side = base.side.indexOf(goal.id);
  if (side >= 0) base.side.splice(side, 1);
  if (section === 'extra' && base.extra.length < 15) {
    const n = editDeck(base, section, goal.id, null, catalog);
    return n && !deckErrors(n, catalog).length ? n : null;
  }
  const copies = bag(base[section]);
  const choices = [...copies.keys()]
    .map((id) => catalog.get(id)!)
    .filter(
      (c) =>
        c.id !== goal.id &&
        !protectedIds.has(c.id) &&
        (copies.get(c.id) ?? 0) > (required.get(c.id) ?? 1) &&
        (section === 'extra' || isMonster(c) === isMonster(goal) || allowDifferentMain),
    )
    .sort(
      (a, b) =>
        Number(b.type === goal.type) - Number(a.type === goal.type) ||
        (copies.get(b.id) ?? 0) - (copies.get(a.id) ?? 0) ||
        a.id - b.id,
    );
  for (const c of choices) {
    const x = cloneDeck(base);
    x[section].splice(x[section].indexOf(c.id), 1);
    const n = editDeck(x, section, goal.id, null, catalog);
    if (n && !deckErrors(n, catalog).length) return n;
  }
  return null;
}
function ensureCopies(
  d: LabDeck,
  goal: LabCard,
  n: number,
  catalog: ReadonlyMap<number, LabCard>,
  required: ReadonlyMap<number, number>,
  protectedIds: ReadonlySet<number>,
): LabDeck | null {
  let deck = cloneDeck(d);
  for (let i = deck.main.filter((x) => x === goal.id).length; i < n; i++) {
    const counts = bag(deck.main),
      cut = [...counts.keys()]
        .map((id) => catalog.get(id)!)
        .filter(
          (c) =>
            c.id !== goal.id &&
            !protectedIds.has(c.id) &&
            isMonster(c) === isMonster(goal) &&
            (counts.get(c.id) ?? 0) > (required.get(c.id) ?? 1),
        )
        .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || a.id - b.id)[0];
    if (!cut) return null;
    const base = cloneDeck(deck);
    base.main.splice(base.main.indexOf(cut.id), 1);
    const next = editDeck(base, 'main', goal.id, null, catalog);
    if (!next || deckErrors(next, catalog).length) return null;
    deck = next;
  }
  return deck;
}
const RITUAL_PROVIDERS = [
  95492061, 23401839, 57617178, 8903700, 30492798, 34358408, 4141820, 77153811,
];
function ritualCore(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): AnchorPlan | null {
  const f = ANCHOR_FACTS[goal.id];
  if (!f) return null;
  const pair =
    goal.type === 'Spell Card' && goal.race === 'Ritual'
      ? f[12].map((id) => ({ spell: goal, boss: catalog.get(id) }))
      : /Ritual/i.test(goal.type)
        ? [...catalog.values()]
            .filter(
              (c) =>
                c.type === 'Spell Card' &&
                c.race === 'Ritual' &&
                ANCHOR_FACTS[c.id]?.[12].includes(goal.id),
            )
            .map((c) => ({ spell: c, boss: goal }))
        : [];
  const chosen = pair
    .filter((x) => x.boss?.level && x.boss.level <= 10)
    .sort((a, b) => a.spell.id - b.spell.id)[0];
  if (!chosen?.boss) return null;
  const boss = chosen.boss,
    spell = chosen.spell,
    level = boss.level!;
  let d = EMPTY_DECK();
  const counts: readonly [number, number][] = [
    [boss.id, Math.min(3, boss.max)],
    [spell.id, Math.min(3, spell.max)],
    [95492061, 3],
    [23401839, 3],
    [57617178, 3],
    [8903700, 3],
    [30492798, 3],
    [34358408, 3],
    [4141820, 2],
    [77153811, 2],
    [25796442, 2],
    [54094821, 2],
    [81439173, 1],
    [74848038, 2],
    [674561, 2],
    ...(level <= 7 ? [[96729612, 3] as [number, number]] : []),
    ...(level <= 6 ? [[54351224, 2] as [number, number]] : []),
    [1475311, 1],
    [54447022, 2],
    [14087893, 1],
  ];
  for (const [id, n] of counts) {
    for (let i = 0; i < n && d.main.length < 40; i++) {
      const next = editDeck(d, 'main', id, null, catalog);
      if (!next) break;
      d = next;
    }
  }
  if (deckErrors(d, catalog).length) return null;
  // Check real physical levels of generic tribute materials can sum exactly to the printed Ritual monster level; exact sum is stricter than "or more".
  const reachable = new Set([0]);
  for (const id of d.main) {
    if (id === boss.id) continue;
    const c = catalog.get(id);
    if (!c?.level || !isMonster(c) || /XYZ|Ritual/i.test(c.type)) continue;
    for (const sum of [...reachable]) if (sum + c.level <= level) reachable.add(sum + c.level);
  }
  if (!reachable.has(level)) return null;
  return result(
    d,
    goal,
    profiles,
    [
      `${spell.name} cita esattamente ${boss.name}; livelli di tributo distinti fisicamente presenti possono sommare ${level}.`,
      `Manju, Senju e Sonic Bird cercano rispettivamente le risorse Rituale; i Djinn offrono materiali rituali e recupero dal GY quando il proprio effetto lo consente.`,
      `Ricetta stampata e accesso ai componenti, non prova del timing o di una mano vincente. Verifica nel motore.`,
    ],
    [
      `${spell.name} explicitly names ${boss.name}; distinct tribute copies can sum to Level ${level}.`,
      `Manju, Senju and Sonic Bird search the respective Ritual resources; Djinn supply Ritual material and GY access where their effects allow it.`,
      `Printed recipe and resources, not proof of timing or a winning opening. Verify with the engine.`,
    ],
    [spell.id, boss.id, ...RITUAL_PROVIDERS],
  );
}
const protectedFusion = new Set([24094653, 79109599, 26902560, 45906428, 213326]);
function fusionCore(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): AnchorPlan | null {
  const r = nativeRecipe(goal),
    facts = ANCHOR_FACTS[goal.id];
  if (r?.kind !== 'fusion' || facts?.[13] || !r.slots.some((s) => s.key === 'code')) return null;
  const base = nativeBlueprint(catalog.get(40854197)!, catalog)?.deck;
  if (!base) return null;
  // Named Main materials only; require physical copies. No contact-only, name substitutions or missing Extra materials assumed.
  const named = r.slots.filter((s) => s.key === 'code').map((s) => catalog.get(Number(s.value)));
  if (named.some((c) => !c || c.isExtraDeck || !/Monster/i.test(c.type))) return null;
  let d = cloneDeck(base);
  const chosen = bag(named.map((c) => c!.id));
  for (const [id, n] of chosen) {
    const c = catalog.get(id)!;
    if (n > c.max) return null;
    const newDeck = ensureCopies(
      d,
      c,
      Math.min(c.max, Math.max(n, 2)),
      catalog,
      chosen,
      protectedFusion,
    );
    if (!newDeck) return null;
    d = newDeck;
  }
  // Add a distinct typed slot if the shared Fusion core doesn't already provide one. Prefer compatible native material in the actual pool.
  for (const slot of r.slots.filter((s) => s.key !== 'code')) {
    if (
      matchFusion(
        r.slots,
        d.main.map((id) => catalog.get(id)!),
      )
    )
      break;
    const available = [...catalog.values()]
      .filter(
        (c) =>
          !c.isExtraDeck &&
          isMonster(c) &&
          materialMatches(c, slot) &&
          !chosen.has(c.id) &&
          !hasTrait(SUPPORT_INDEX[c.id], S.cannotNormal),
      )
      .sort((a, b) => Number((b.level ?? 0) <= 4) - Number((a.level ?? 0) <= 4) || a.id - b.id);
    const c = available[0];
    if (!c) return null;
    const next = ensureCopies(d, c, Math.min(2, c.max), catalog, chosen, protectedFusion);
    if (!next) return null;
    d = next;
    chosen.set(c.id, 1);
  }
  if (
    !d.main.includes(24094653) ||
    !matchFusion(
      r.slots,
      d.main.map((id) => catalog.get(id)!),
    )
  )
    return null;
  const n = insert(d, goal, catalog);
  if (!n) return null;
  return result(
    n,
    goal,
    profiles,
    [
      `Materiali nominati della ricetta in Main (${[...chosen.keys()].map((id) => catalog.get(id)?.name).join(', ')}), verificati con un abbinamento di copie fisiche distinte.`,
      `Polymerization e recupero condivisi con il core Fusione HERO indipendente. I materiali nominati sono stati inseriti al posto di copie ridondanti.`,
      `Ipotesi Fusione: le procedure speciali non indicizzate o le limitazioni aggiuntive possono impedire la giocata, verifica nell’EDOPro.`,
    ],
    [
      `Named recipe materials in Main (${[...chosen.keys()].map((id) => catalog.get(id)?.name).join(', ')}), checked on distinct physical copies.`,
      `Polymerization and recovery shared with an independent HERO Fusion core. Named materials replace redundant copies.`,
      `Fusion hypothesis: unindexed special procedures or additional restrictions may block the play; verify in EDOPro.`,
    ],
    [24094653, 79109599, ...chosen.keys()],
  );
}
function styleCore(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): AnchorPlan | null {
  const f = ANCHOR_FACTS[goal.id],
    q = SUPPORT_INDEX[goal.id];
  if (
    !f ||
    goal.isExtraDeck ||
    isMonster(goal) ||
    f[10] ||
    q?.named?.length ||
    q?.families?.length ||
    f[3].length ||
    f[4].length ||
    f[5].length ||
    f[6] ||
    f[7] ||
    f[8].length
  )
    return null;
  const modes: [boolean, readonly [number, number][], number[], string, string][] = [
    [
      !!(f[9] & 32),
      BURN,
      [91623717, 24068492, 27053506, 29843091, 98444741],
      'Danno LP avversario nel testo; core Chain Burn usa Trappole concatenabili, Ojama Trio alimenta Just Desserts/Secret Barrel.',
      'Opponent LP damage in text; Chain Burn uses chainable traps, Ojama Trio feeds Just Desserts/Secret Barrel.',
    ],
    [
      !!(f[9] & 64),
      HEAL,
      [64752646, 87102774, 35346968, 22567609],
      'Recupero LP nel testo; Fire Princess converte aumenti dei propri LP in danno, con Ladybug/Wishes/Momonga.',
      'LP recovery in text; Fire Princess converts own LP gains into damage, supported by Ladybug/Wishes/Momonga.',
    ],
    [
      goal.race === 'Equip',
      EQUIP,
      [84430950, 22609617, 93013676, 73431236, 52105192],
      'Magia Equipaggiamento senza bersaglio nominato; Ben Kei/Mataza/Maha Vailo e Hidden Armory/Kotetsu creano un motore Equip indipendente.',
      'Equip Spell without named target; Ben Kei/Mataza/Maha Vailo and Hidden Armory/Kotetsu form an independent Equip engine.',
    ],
  ];
  for (const [ok, pack, support, it, en] of modes) {
    if (!ok) continue;
    const base = makePack(pack, catalog);
    if (!base) continue;
    const d = insert(base, goal, catalog, new Map(), new Set(support), true);
    if (!d) continue;
    return result(
      d,
      goal,
      profiles,
      [
        it,
        'Una sola sostituzione nel core, effetto/condizione del nuovo supporto da validare. Non è una promessa di combo.',
      ],
      [
        en,
        'One replacement in the core; validate the new card’s effect/condition. No guaranteed combo.',
      ],
      support,
    );
  }
  return null;
}
export function independentAnchorFallback(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): AnchorPlan | null {
  return (
    ritualCore(goal, catalog, profiles) ??
    fusionCore(goal, catalog, profiles) ??
    synchroCore(goal, catalog, profiles) ??
    umiCore(goal, catalog, profiles) ??
    styleCore(goal, catalog, profiles)
  );
}

function synchroCore(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): AnchorPlan | null {
  const req = nativeRecipe(goal);
  if (req?.kind !== 'synchro' || !goal.level || goal.level > 12) return null;
  const base = nativeBlueprint(catalog.get(44508094)!, catalog)?.deck;
  if (!base) return null;
  const normal = (c: LabCard) =>
    !c.isExtraDeck &&
    isMonster(c) &&
    !!c.level &&
    c.level <= 4 &&
    !/Ritual/i.test(c.type) &&
    !hasTrait(SUPPORT_INDEX[c.id], S.cannotNormal) &&
    !hasTrait(SUPPORT_INDEX[c.id], S.summonRestriction);
  const all = [...catalog.values()].filter(normal),
    owned = new Set(base.main),
    rank = (a: LabCard, b: LabCard) =>
      Number(owned.has(b.id)) - Number(owned.has(a.id)) || a.id - b.id;
  const tuners = all
    .filter((c) => /Tuner/i.test(c.type) && materialMatches(c, req.tuner))
    .sort(rank)
    .slice(0, 30);
  const non = all
    .filter((c) => !/Tuner/i.test(c.type) && materialMatches(c, req.nonTuner))
    .sort(rank);
  const pool: LabCard[] = [];
  for (let lv = 1; lv <= 4; lv++)
    for (const c of non.filter((c) => c.level === lv).slice(0, 5))
      for (let i = 0; i < Math.min(c.max, req.max); i++) pool.push(c);
  let selected: LabCard[] | null = null;
  for (const t of tuners) {
    const cards = [t, ...pool],
      match = matchSynchro(req, goal.level, cards);
    if (match) {
      selected = match.map((i) => cards[i]);
      break;
    }
  }
  if (!selected) return null;
  const required = bag(selected.map((c) => c.id)),
    protectedIds = new Set([67723438, 1845204, 25259669, 18063928, 65367484]);
  let d = cloneDeck(base);
  for (const [id, n] of required) {
    const c = catalog.get(id)!;
    const next = ensureCopies(
      d,
      c,
      Math.min(c.max, Math.max(n, 2)),
      catalog,
      required,
      protectedIds,
    );
    if (!next) return null;
    d = next;
  }
  if (
    !matchSynchro(
      req,
      goal.level,
      d.main.map((id) => catalog.get(id)!),
    )
  )
    return null;
  const out = insert(d, goal, catalog);
  if (!out) return null;
  return result(
    out,
    goal,
    profiles,
    [
      `Ricetta Synchro stampata con copie distinte: ${selected.map((c) => c.name).join(' + ')} sommano Lv${goal.level}, soddisfano Tuner/non-Tuner e filtri indicizzati.`,
      `Motore E-Teleport/Instant Fusion, Goblindbergh/Tin e corpi indipendenti; la disponibilità fisica non dimostra l’Evocazione simultanea sul campo.`,
      `Prototipo esplorativo: verifica restrizioni, effetti e timing nel motore.`,
    ],
    [
      `Printed Synchro recipe with distinct copies: ${selected.map((c) => c.name).join(' + ')} sum to Level ${goal.level}, matching indexed Tuner/non-Tuner filters.`,
      `Independent E-Teleport/Instant Fusion and Goblindbergh/Tin bodies; physical availability is not proof of simultaneous field access.`,
      `Exploratory prototype: confirm restrictions, effects and timing in engine.`,
    ],
    [...required.keys(), 67723438, 1845204, 25259669],
  );
}
export function namedAnchorFallback(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
  resolve: (card: LabCard) => AnchorPlan,
): AnchorPlan | null {
  const f = ANCHOR_FACTS[goal.id],
    q = SUPPORT_INDEX[goal.id];
  if (goal.isExtraDeck || !f) return null;
  const named = [...new Set([...(q?.named ?? []), ...f[11]])].filter(
    (id) => id !== goal.id && catalog.has(id),
  );
  if (!named.length || named.length > 5) return null;
  for (const id of named) {
    const partner = catalog.get(id)!,
      p = resolve(partner);
    if (!p.deck || p.kind === 'unsupported') continue;
    let d = cloneDeck(p.deck);
    if (d.main.includes(goal.id))
      return result(
        d,
        goal,
        profiles,
        [
          `La carta è già presente nel modulo costruito per ${partner.name}, citato nel suo testo. Verificare condizioni e la procedura reale.`,
        ],
        [
          `Card already occurs in the module built for ${partner.name}, named in its text. Verify conditions and actual procedure.`,
        ],
        [id, ...p.markers],
      );
    const addCards = [goal, ...named.filter((x) => x !== id).map((x) => catalog.get(x)!)];
    let ok = true;
    for (const a of addCards) {
      const section = a.isExtraDeck ? 'extra' : 'main';
      if (d[section].includes(a.id)) continue;
      const side = d.side.indexOf(a.id);
      if (side >= 0) d.side.splice(side, 1);
      const next = editDeck(d, section, a.id, null, catalog);
      if (!next) {
        ok = false;
        break;
      }
      d = next;
    }
    if (!ok || deckErrors(d, catalog).length || !d.main.includes(goal.id)) continue;
    if (addCards.some((a) => a.isExtraDeck && !p.deck!.extra.includes(a.id))) continue;
    return result(
      d,
      goal,
      profiles,
      [
        `Dipendenza/menzione letterale del testo: ${named.map((id) => catalog.get(id)?.name).join(', ')}. Modulo legale separato costruito per ${partner.name}, con risorse nominate fisicamente presenti.`,
        `Variante da ${d.main.length} carte, motore originale conservato: le citazioni non garantiscono la compatibilità reciproca di tutti gli effetti. Verifica condizioni, bersagli e timing.`,
      ],
      [
        `Literal named dependency/mention: ${named.map((id) => catalog.get(id)?.name).join(', ')}. Separate legal module built for ${partner.name}, named resources physically present.`,
        `Variant has ${d.main.length} cards and retains the engine: quotations do not guarantee that all effects work together. Verify conditions, targets and timing.`,
      ],
      [...named, ...p.markers],
    );
  }
  return null;
}
function umiCore(
  goal: LabCard,
  catalog: ReadonlyMap<number, LabCard>,
  profiles: ReadonlyMap<number, SemanticCardProfile>,
): AnchorPlan | null {
  const umi = 22702055,
    ocean = 295517,
    lemuria = 34103656,
    known = [
      umi,
      ocean,
      lemuria,
      43797906,
      65496056,
      3643300,
      37721209,
      10485110,
      18605135,
      24435369,
      43793530,
      43889633,
    ];
  const facts = ANCHOR_FACTS[goal.id];
  if (
    goal.isExtraDeck ||
    (!known.includes(goal.id) && !facts?.[11].includes(umi) && !facts?.[11].includes(ocean))
  )
    return null;
  const field = goal.id === umi ? umi : ocean;
  // A Legendary Ocean is always treated as Umi, so never mix three physical copies of each. Warrior searches Ocean only.
  const pack: readonly [number, number][] = [
    [field === ocean ? 43797906 : 17201174, 3],
    [65496056, 3],
    [3643300, 2],
    [37721209, 2],
    [57839750, 3],
    [40916023, 2],
    [24435369, 2],
    [93920745, 2],
    [10485110, 1],
    [field, goal.id === lemuria ? 2 : 3],
    ...(goal.id === lemuria ? [[lemuria, 1] as [number, number]] : []),
    [73628505, 2],
    [18605135, 2],
    [51562916, 2],
    [96947648, 2],
    [31036355, 2],
    [49669730, 2],
    [33057951, 1],
    [6540606, 2],
    [97077563, 2],
  ];
  const base = makePack(pack, catalog);
  if (!base) return null;
  const d = base.main.includes(goal.id)
    ? base
    : insert(base, goal, catalog, new Map(), new Set([field, 65496056, 37721209, 43797906]), true);
  if (!d) return null;
  if (goal.id === lemuria) {
    const extra = [
      31320433, 95992081, 78156759, 440556, 21044178, 48739166, 92661479, 15561463, 64554883,
      74371660, 80117527, 22110647, 36076683, 10002346, 59170782,
    ];
    const variant = { ...d, extra: extra.filter((id) => catalog.get(id)?.isExtraDeck) };
    if (!deckErrors(variant, catalog).length) d.extra = variant.extra;
  }
  return result(
    d,
    goal,
    profiles,
    [
      'Core Umi/Water indipendente: Codarus e Daedalus consumano Umi per rimozione; Tornado Wall e Fisherman richiedono Umi sul campo. A Legendary Ocean è sempre trattato come Umi: con Lemuria e Umi il limite totale è tre copie.',
      'Con Ocean, Warrior of Atlantis cerca il terreno e i WATER perdono un Livello; i Lv5 possono essere Evocati Normalmente senza Tributo mentre Ocean è attiva. Questo può cambiare i ranghi Xyz: verifica i materiali e gli altri effetti.',
    ],
    [
      'Independent Umi/Water core: Codarus and Daedalus spend Umi for removal; Tornado Wall and Fisherman require Umi on field. A Legendary Ocean is always treated as Umi: Umi and Lemuria share the same total three-copy limit.',
      'With Ocean, Warrior of Atlantis searches the Field Spell and WATER monsters lose a Level; Level 5 WATER can be Normal Summoned without Tribute while active. This changes Xyz ranks: verify materials and effects.',
    ],
    [field, 65496056, 37721209, 18605135, 43797906],
  );
}
