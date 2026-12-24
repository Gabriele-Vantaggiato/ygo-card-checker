// Independent declarative strategy interpreter. Profiles are data, not code.
// All predicates are finite and allowlisted; no eval, external mod loading, or deck-order access.
import { readFileSync } from 'node:fs';
import { hatChoice, createHatMemory } from './hat-policy.mjs';
import {
  xyzMaterialChoice,
  cardRank,
  cardLevel,
  isXyz,
  materialValue,
} from './xyz-material-policy.mjs';
const LIMIT = Object.freeze({
  profiles: 8,
  rules: 40,
  conditions: 8,
  ids: 24,
  plans: 8,
  steps: 16,
});
const KEY = /^[a-z][a-z0-9-]{0,40}$/;
const PROFILE = /^hat-[a-z][a-z0-9-]{0,30}-v1$/;
const ZONES = new Set(['hand', 'field', 'grave', 'spells', 'extra', 'enemy-visible-field']);
const KIND = new Set(['monster', 'spell', 'fiend', 'level4', 'xyz']);
const SCOPE = new Set([
  'own-hand',
  'own-field',
  'own-grave',
  'own-deck-offer',
  'own-extra',
  'enemy-visible-field',
  'enemy-grave',
]);
const ACTIONS = {
  idle: new Set(['activate', 'normal', 'special', 'set-spell', 'set-monster']),
  chain: new Set(['activate']),
  trigger: new Set(['accept']),
};
const num = (x) => Number(x ?? 0);
const ownFace = (c) => c && Boolean(c.position & 5);
function fail(label, msg) {
  throw Error('CPU strategy ' + label + ': ' + msg);
}
function exact(obj, keys, label) {
  if (
    !obj ||
    typeof obj !== 'object' ||
    Array.isArray(obj) ||
    Object.getPrototypeOf(obj) !== Object.prototype
  )
    fail(label, 'object required');
  for (const k of Object.keys(obj)) if (!keys.includes(k)) fail(label, 'unsupported field ' + k);
}
function array(v, max, label, min = 0) {
  if (!Array.isArray(v) || v.length < min || v.length > max)
    fail(label, 'array length ' + min + '..' + max);
  return v;
}
function integer(v, min, max, label) {
  if (!Number.isInteger(v) || v < min || v > max) fail(label, 'integer ' + min + '..' + max);
  return v;
}
function key(v, label) {
  if (typeof v !== 'string' || !KEY.test(v)) fail(label, 'invalid key');
  return v;
}
function ids(v, label, required = false) {
  if (v === undefined && !required) return [];
  return [
    ...new Set(
      array(v, LIMIT.ids, label, required ? 1 : 0).map((id) => integer(id, 1, 99999999, label)),
    ),
  ];
}
function conditions(v, label) {
  if (v === undefined) return [];
  return array(v, LIMIT.conditions, label).map((c, i) => {
    const l = label + '.' + i;
    if (c?.fact !== undefined) {
      exact(c, ['fact', 'value', 'not'], l);
      if (!['astral-ready', 'turn-at-most', 'own-turn'].includes(c.fact)) fail(l, 'unknown fact');
      if (c.not !== undefined && typeof c.not !== 'boolean') fail(l, 'not must be boolean');
      if (c.fact === 'turn-at-most') integer(c.value, 1, 200, l);
      else if (c.value !== undefined) fail(l, 'unexpected value');
      return { ...c };
    }
    exact(c, ['zone', 'ids', 'kind', 'min', 'max'], l);
    if (!ZONES.has(c.zone) || (c.kind !== undefined && !KIND.has(c.kind)))
      fail(l, 'unsupported zone or kind');
    if (c.min === undefined && c.max === undefined) fail(l, 'min or max required');
    const min = c.min === undefined ? 0 : integer(c.min, 0, 60, l),
      max = c.max === undefined ? 60 : integer(c.max, 0, 60, l);
    if (min > max) fail(l, 'min exceeds max');
    return { ...c, ids: ids(c.ids, l + '.ids'), min, max };
  });
}
const unique = (xs, label) => {
  if (new Set(xs).size !== xs.length) fail(label, 'duplicate rule key');
};
function actionRule(r, label, hold = false) {
  exact(
    r,
    hold
      ? ['key', 'cards', 'prompt', 'action', 'zone', 'when']
      : ['key', 'cards', 'prompt', 'action', 'zone', 'when', 'priority', 'limit'],
    label,
  );
  const k = key(r.key, label);
  if (!Object.hasOwn(ACTIONS, r.prompt) || !ACTIONS[r.prompt].has(r.action))
    fail(label, 'unsupported prompt/action');
  if (r.zone !== undefined && !['hand', 'field', 'grave', 'spells', 'extra'].includes(r.zone))
    fail(label, 'invalid source zone');
  return {
    key: k,
    cards: ids(r.cards, label + '.cards', true),
    prompt: r.prompt,
    action: r.action,
    zone: r.zone,
    when: conditions(r.when, label + '.when'),
    priority: hold ? 0 : integer(r.priority ?? 50, 1, 100, label),
    limit: hold ? 3 : integer(r.limit ?? 1, 1, 3, label),
  };
}
function selectionRule(r, label) {
  exact(
    r,
    [
      'key',
      'sources',
      'from',
      'hint',
      'scope',
      'mode',
      'prefer',
      'avoid',
      'order',
      'priority',
      'when',
    ],
    label,
  );
  if (
    !['effect', 'subject'].includes(r.from) ||
    !SCOPE.has(r.scope) ||
    !['target', 'fodder', 'material'].includes(r.mode)
  )
    fail(label, 'invalid selection');
  if (r.order !== undefined && !['strongest', 'weakest'].includes(r.order))
    fail(label, 'invalid order');
  const hint = integer(r.hint, 1, 9999, label);
  if (![500, 501, 502, 503, 504, 505, 506, 509, 513, 514, 519, 551].includes(hint))
    fail(label, 'unsupported hint');
  if (r.mode === 'material' && (r.from !== 'subject' || hint !== 513 || r.scope !== 'own-field'))
    fail(label, 'material must be exact Xyz prompt, own field');
  if (r.mode === 'fodder' && r.scope.startsWith('enemy'))
    fail(label, 'opposing card cannot be fodder');
  const prefer = ids(r.prefer, label + '.prefer'),
    avoid = ids(r.avoid, label + '.avoid');
  if (!prefer.length && !avoid.length && !r.order) fail(label, 'selection has no preference');
  if (prefer.some((id) => avoid.includes(id))) fail(label, 'same card preferred and avoided');
  return {
    ...r,
    key: key(r.key, label),
    sources: ids(r.sources, label + '.sources', true),
    hint,
    prefer,
    avoid,
    priority: integer(r.priority ?? 50, 1, 100, label),
    when: conditions(r.when, label + '.when'),
  };
}
function freeze(o) {
  if (o && typeof o === 'object') {
    for (const v of Object.values(o)) freeze(v);
    Object.freeze(o);
  }
  return o;
}
export function validateStrategy(p) {
  exact(
    p,
    ['version', 'id', 'label', 'archetype', 'activation', 'hold', 'selection', 'plans'],
    'profile',
  );
  if (p.version !== 1) fail(p.id ?? 'profile', 'unsupported schema version');
  if (typeof p.id !== 'string' || !PROFILE.test(p.id)) fail('profile', 'invalid profile ID');
  if (
    typeof p.label !== 'string' ||
    !p.label.trim() ||
    p.label.length > 64 ||
    typeof p.archetype !== 'string' ||
    !p.archetype.trim() ||
    p.archetype.length > 50
  )
    fail(p.id, 'invalid label/archetype');
  const activation = array(p.activation ?? [], LIMIT.rules, p.id + '.activation').map((r, i) =>
      actionRule(r, p.id + '.activation.' + i),
    ),
    hold = array(p.hold ?? [], LIMIT.rules, p.id + '.hold').map((r, i) =>
      actionRule(r, p.id + '.hold.' + i, true),
    ),
    selection = array(p.selection ?? [], LIMIT.rules, p.id + '.selection').map((r, i) =>
      selectionRule(r, p.id + '.selection.' + i),
    );
  if (activation.length + hold.length + selection.length > LIMIT.rules)
    fail(p.id, 'too many rules');
  const plans = array(p.plans ?? [], LIMIT.plans, p.id + '.plans').map((r, i) => {
    const l = p.id + '.plans.' + i;
    exact(r, ['key', 'steps', 'when'], l);
    const steps = array(r.steps, LIMIT.steps, l + '.steps', 1).map((s) => key(s, l));
    unique(steps, l);
    if (steps.some((s) => !activation.some((a) => a.key === s))) fail(l, 'unknown action step');
    return { key: key(r.key, l), steps, when: conditions(r.when, l + '.when') };
  });
  unique(
    [...activation, ...hold, ...selection, ...plans].map((r) => r.key),
    p.id,
  );
  return freeze({
    version: 1,
    id: p.id,
    label: p.label,
    archetype: p.archetype,
    activation,
    hold,
    selection,
    plans,
  });
}
const raw = JSON.parse(
  readFileSync(new URL('./strategy-profiles.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''),
);
const list = array(raw, LIMIT.profiles, 'profiles', 1).map(validateStrategy);
unique(
  list.map((p) => p.id),
  'profiles',
);
export const DECLARATIVE_PROFILES = Object.freeze(list);
export const STRATEGY_BY_ID = Object.freeze(Object.fromEntries(list.map((p) => [p.id, p])));
export function createStrategyMemory() {
  const hat = createHatMemory();
  return {
    hat,
    interventions: hat.interventions,
    turn: null,
    seen: new Set(),
    attempts: new Map(),
  };
}
function snapshot(engine, seat, api) {
  const L = api.OcgLocation;
  const q = (p, zone) => engine.query(p, zone).filter(Boolean);
  const allOwn = q(seat, L.MZONE),
    own = allOwn.filter(ownFace);
  const back = q(seat, L.SZONE);
  // Never query opposing hand, Deck or Extra. Filter hidden field cards by position
  // before reading code, stats, or applying criteria. Graveyards are public.
  const enemyMonsters = q(1 - seat, L.MZONE).filter(ownFace);
  const enemySpells = q(1 - seat, L.SZONE).filter(ownFace);
  return {
    hand: q(seat, L.HAND),
    field: own,
    allOwn,
    spells: back,
    grave: q(seat, L.GRAVE),
    extra: q(seat, L.EXTRA),
    enemyMonsters,
    enemySpells,
    enemyVisible: [...enemyMonsters, ...enemySpells],
    enemyGrave: q(1 - seat, L.GRAVE),
  };
}
function matchesKind(card, kind, data, api) {
  if (!kind) return true;
  const d = data[card.code] ?? {};
  if (kind === 'monster') return Boolean(num(d.type) & 1);
  if (kind === 'spell') return Boolean(num(d.type) & 2);
  if (kind === 'fiend') return String(d.race) === String(api.OcgRace?.FIEND ?? 8); // actual OCG enum, fallback 0x8
  if (kind === 'level4')
    return Boolean(num(d.type) & 1) && !isXyz(data, card) && cardLevel(data, card) === 4;
  if (kind === 'xyz') return isXyz(data, card);
  return false;
}
function astralReady(s, data) {
  const own = s.field.filter((c) => isXyz(data, c));
  const high = Math.max(0, ...own.map((c) => cardRank(data, c)));
  return own.some(
    (c) =>
      cardRank(data, c) === high &&
      s.extra.some(
        (x) =>
          isXyz(data, x) &&
          cardRank(data, x) === high + 2 &&
          String(data[c.code]?.race) === String(data[x.code]?.race) &&
          num(data[c.code]?.attribute) === num(data[x.code]?.attribute),
      ),
  );
}
function matchConditions(when, s, engine, seat, data, api) {
  return when.every((c) => {
    if (c.fact) {
      const value =
        c.fact === 'astral-ready'
          ? astralReady(s, data)
          : c.fact === 'own-turn'
            ? engine.player === seat
            : engine.turn <= c.value;
      return c.not ? !value : value;
    }
    const cards =
      c.zone === 'enemy-visible-field'
        ? s.enemyVisible
        : c.zone === 'field' && !c.kind && !c.ids.length
          ? s.allOwn
          : s[c.zone];
    const n = cards.filter(
      (card) =>
        (!c.ids.length || c.ids.includes(card.code)) && matchesKind(card, c.kind, data, api),
    ).length;
    return n >= c.min && n <= c.max;
  });
}
function promptName(m, M) {
  return m.type === M.SELECT_IDLECMD
    ? 'idle'
    : m.type === M.SELECT_CHAIN
      ? 'chain'
      : m.type === M.SELECT_EFFECTYN
        ? 'trigger'
        : null;
}
function zoneName(location, L) {
  return location === L.HAND
    ? 'hand'
    : location === L.MZONE
      ? 'field'
      : location === L.GRAVE
        ? 'grave'
        : location === L.SZONE || location === L.FZONE
          ? 'spells'
          : location === L.EXTRA
            ? 'extra'
            : null;
}
function sameResponse(a, b) {
  return (
    !!a &&
    !!b &&
    a.type === b.type &&
    a.action === b.action &&
    a.index === b.index &&
    a.yes === b.yes
  );
}
function offeredActions(engine, m, seat, api) {
  const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = api;
  const prompt = promptName(m, M);
  if (!prompt) return [];
  const names = new Map([
    [I.SELECT_ACTIVATE, ['activate', 'activates']],
    [I.SELECT_SUMMON, ['normal', 'summons']],
    [I.SELECT_SPECIAL_SUMMON, ['special', 'special_summons']],
    [I.SELECT_SPELL_SET, ['set-spell', 'spell_sets']],
    [I.SELECT_MONSTER_SET, ['set-monster', 'monster_sets']],
  ]);
  return engine
    .choices(m)
    .map((c) => {
      const r = c.response;
      let action, source;
      if (prompt === 'idle') {
        const v = names.get(r?.action);
        if (v) {
          action = v[0];
          source = m[v[1]]?.[r.index];
        } else if (
          r?.type === R.SELECT_IDLECMD &&
          (r.action === I.TO_BP || r.action === I.TO_M2 || r.action === I.TO_EP)
        )
          action = 'phase';
      } else if (prompt === 'chain') {
        if (r?.type === R.SELECT_CHAIN && Number.isInteger(r.index)) {
          action = 'activate';
          source = m.selects?.[r.index];
        } else if (r?.type === R.SELECT_CHAIN && r.index === null) action = 'pass';
      } else if (r?.type === R.SELECT_EFFECTYN) {
        action = r.yes === true ? 'accept' : 'pass';
        source = m;
      }
      const own = source?.controller === undefined || source.controller === seat;
      return {
        choice: c,
        response: r,
        prompt,
        action,
        zone: zoneName(source?.location, L),
        code: own ? Number(c.code ?? source?.code ?? 0) : 0,
      };
    })
    .filter((x) => x.action && x.response);
}
function matchesAction(rule, x) {
  return (
    rule.prompt === x.prompt &&
    rule.action === x.action &&
    rule.cards.includes(x.code) &&
    (!rule.zone || x.zone === rule.zone)
  );
}
const ownSource = (engine, seat, from) =>
  from === 'subject'
    ? Number(engine.materialSubject ?? 0)
    : engine.effect?.player === seat
      ? Number(engine.effect.code ?? 0)
      : 0;
function selectCandidate(c, seat, scope, s, api) {
  const L = api.OcgLocation;
  if (scope === 'enemy-visible-field') {
    if (c?.controller !== 1 - seat) return null;
    const pool =
      c.location === L.MZONE ? s.enemyMonsters : c.location === L.SZONE ? s.enemySpells : [];
    return pool.find((x) => x.sequence === c.sequence) ?? null; // do not inspect hidden raw identity
  }
  if (scope === 'enemy-grave') {
    if (c?.controller !== 1 - seat || c.location !== L.GRAVE) return null;
    return s.enemyGrave.find((x) => x.sequence === c.sequence) ?? null;
  }
  if (c?.controller !== seat) return null;
  if (scope === 'own-deck-offer') return c.location === L.DECK && c.code > 0 ? c : null; // legal offered search, not Deck query
  if (scope === 'own-hand') return c.location === L.HAND ? c : null;
  if (scope === 'own-grave') return c.location === L.GRAVE ? c : null;
  if (scope === 'own-extra') return c.location === L.EXTRA ? c : null;
  if (scope === 'own-field')
    return c.location === L.MZONE
      ? (s.allOwn.find((x) => x.sequence === c.sequence) ?? null)
      : c.location === L.SZONE
        ? (s.spells.find((x) => x.sequence === c.sequence) ?? null)
        : null;
  return null;
}
function value(rule, c, data) {
  const index = rule.prefer.indexOf(c.code);
  const strength = Math.max(
    0,
    num(c.attack ?? data[c.code]?.attack),
    num(c.defense ?? data[c.code]?.defense),
  );
  return (
    (index >= 0 ? index * 1000 : rule.prefer.length * 1000) +
    (rule.avoid.includes(c.code) ? 100000 : 0) +
    (rule.order === 'strongest' ? -strength / 100 : rule.order === 'weakest' ? strength / 100 : 0)
  );
}
function chooseSelection(profile, m, s, engine, seat, data, api) {
  const { OcgMessageType: M, OcgResponseType: R } = api;
  if (![M.SELECT_CARD, M.SELECT_UNSELECT_CARD].includes(m.type)) return null;
  const rules = profile.selection
    .filter(
      (r) =>
        r.hint === engine.selectionHint &&
        r.sources.includes(ownSource(engine, seat, r.from)) &&
        matchConditions(r.when, s, engine, seat, data, api),
    )
    .sort((a, b) => b.priority - a.priority || a.key.localeCompare(b.key));
  for (const rule of rules) {
    const k = 'strategy.' + rule.key;
    if (rule.mode === 'material') {
      const material = xyzMaterialChoice(
        engine,
        seat,
        data,
        api,
        m,
        new Set(rule.sources),
        (c) => value(rule, c, data) * 10 + materialValue(data, c),
      );
      if (material) return { response: material.response, rule: k };
      continue;
    }
    if (m.type !== M.SELECT_CARD || m.min !== 1 || m.max !== 1 || !Array.isArray(m.selects))
      continue;
    // Do not infer multi-target costs. Examine actual core candidates; mixed own/enemy
    // scopes are allowed only by narrowing to one explicitly public legal card.
    const allowed = m.selects.flatMap((card, i) => {
      const c = selectCandidate(card, seat, rule.scope, s, api);
      return c && c.code > 0 ? [{ c, i, score: value(rule, c, data) }] : [];
    });
    const candidates = allowed.filter((x) => !rule.avoid.includes(x.c.code));
    if (!candidates.length) continue;
    if (
      rule.prefer.length &&
      !rule.order &&
      !rule.avoid.length &&
      !candidates.some((x) => rule.prefer.includes(x.c.code))
    )
      continue;
    if (
      !rule.prefer.length &&
      !rule.order &&
      rule.avoid.length &&
      !allowed.some((x) => rule.avoid.includes(x.c.code))
    )
      continue;
    const best = candidates.sort(
      (a, b) => a.score - b.score || a.c.code - b.c.code || a.i - b.i,
    )[0];
    return { response: { type: R.SELECT_CARD, indicies: [best.i] }, rule: k };
  }
  return null;
}
function once(memory, d, engine, seat, m, s) {
  const adr = (c) => [c.controller, c.location, c.sequence];
  const key = JSON.stringify([
    engine.turn,
    engine.phase,
    seat,
    d.rule,
    d.response,
    s.field.map((c) => [c.code, c.sequence, c.position]),
    s.hand.map((c) => c.code).sort(),
    s.grave.map((c) => c.code).sort(),
    s.spells.map((c) => [c.code, c.sequence, c.position]),
    s.enemyVisible.map((c) => [c.code, c.sequence, c.position]),
    m.type,
    m.select_cards?.map(adr),
    m.unselect_cards?.map(adr),
    m.selects?.map(adr),
    m.activates?.map(adr),
    m.summons?.map(adr),
    m.special_summons?.map(adr),
    engine.materialSubject,
    engine.effect?.code,
    engine.selectionHint,
  ]);
  if (memory.seen.has(key) || memory.seen.size >= 256) return false;
  memory.seen.add(key);
  memory.interventions[d.rule] = (memory.interventions[d.rule] ?? 0) + 1;
  return true;
}
function decide(profile, m, s, engine, seat, data, api, memory) {
  const { OcgMessageType: M, SelectIdleCMDAction: I } = api;
  const selection = chooseSelection(profile, m, s, engine, seat, data, api);
  if (selection && once(memory, selection, engine, seat, m, s)) return selection;
  const actions = offeredActions(engine, m, seat, api);
  if (!actions.length) return null;
  const holds = profile.hold.filter((r) => matchConditions(r.when, s, engine, seat, data, api));
  const forced = m.type === M.SELECT_CHAIN && m.forced;
  const held = (x) => !forced && holds.some((r) => matchesAction(r, x));
  const ordered = [];
  // A plan is an ordered *priority* over currently offered steps, not an instruction
  // to fabricate a missing predecessor. Each step retains its own guard and turn limit.
  for (const plan of profile.plans)
    if (matchConditions(plan.when, s, engine, seat, data, api))
      for (const key of plan.steps) if (!ordered.includes(key)) ordered.push(key);
  for (const rule of [...profile.activation].sort((a, b) => {
    const ai = ordered.indexOf(a.key),
      bi = ordered.indexOf(b.key);
    return (
      (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) ||
      b.priority - a.priority ||
      a.key.localeCompare(b.key)
    );
  })) {
    if (
      (memory.attempts.get(rule.key) ?? 0) >= rule.limit ||
      !matchConditions(rule.when, s, engine, seat, data, api)
    )
      continue;
    const x = actions.find((a) => matchesAction(rule, a) && !held(a));
    if (!x) continue;
    const d = { response: x.response, rule: 'strategy.' + rule.key };
    if (once(memory, d, engine, seat, m, s)) {
      memory.attempts.set(rule.key, (memory.attempts.get(rule.key) ?? 0) + 1);
      return d;
    }
  }
  const active = actions.filter(held);
  if (!active.length) return null;
  // Only on a prompt containing an explicitly held offered action, ask the established CPU
  // exactly once. Returning the already-computed unmodified response prevents a duplicate call.
  // Mandatory choices and absence of an offered safe alternative never force an illegal hold.
  const baseline = engine.auto();
  const proposed = actions.find((a) => sameResponse(a.response, baseline));
  if (!proposed || !held(proposed))
    return { response: baseline, rule: 'strategy.hold.baseline', passthrough: true };
  const hold = holds.find((r) => matchesAction(r, proposed));
  // Optional chain/effect may pass; in an idle prompt use a legal normal/special
  // alternative first (e.g. another Scrap normal), then progress phase.
  let alternative = actions.find((a) => a.action === 'pass' && !held(a));
  if (!alternative && m.type === M.SELECT_IDLECMD) {
    alternative = actions
      .filter((a) => ['normal', 'special'].includes(a.action) && !held(a) && a.code > 0)
      .sort(
        (a, b) =>
          value({ prefer: [], avoid: [], order: 'strongest' }, a, data) -
            value({ prefer: [], avoid: [], order: 'strongest' }, b, data) || a.code - b.code,
      )[0];
    alternative ??= actions.find((a) => a.action === 'phase' && a.response.action === I.TO_BP);
    alternative ??= actions.find((a) => a.action === 'phase' && a.response.action === I.TO_EP);
  }
  if (!alternative)
    return { response: baseline, rule: 'strategy.hold.no-alternative', passthrough: true };
  const d = { response: alternative.response, rule: 'strategy.hold.' + hold.key };
  return once(memory, d, engine, seat, m, s)
    ? d
    : { response: baseline, rule: 'strategy.hold.repeat', passthrough: true };
}
export function chooseDeclarative(profile, engine, seat, data, api, memory) {
  const pending = engine.pending,
    M = api.OcgMessageType;
  if (
    !pending ||
    pending.player !== seat ||
    ![
      M.SELECT_IDLECMD,
      M.SELECT_CHAIN,
      M.SELECT_EFFECTYN,
      M.SELECT_CARD,
      M.SELECT_UNSELECT_CARD,
    ].includes(pending.type)
  )
    return null;
  if (memory.turn !== engine.turn) {
    memory.turn = engine.turn;
    memory.seen.clear();
    memory.attempts.clear();
  }
  const read = () =>
    decide(
      profile,
      engine.promptView?.(pending) ?? pending,
      snapshot(engine, seat, api),
      engine,
      seat,
      data,
      api,
      memory,
    );
  return typeof engine.viewedBy === 'function' ? engine.viewedBy(seat, read) : read();
}
export function createDeclarativePolicy(profile) {
  return {
    memory: createStrategyMemory(),
    choose: (engine, seat, data, api, memory) =>
      chooseDeclarative(profile, engine, seat, data, api, memory) ??
      hatChoice(engine, seat, data, api, memory.hat),
  };
}
