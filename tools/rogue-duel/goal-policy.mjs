// Goal-seeking vertical for actual legal EDOPro actions. Independent, bounded
// heuristics; no simulated deck inspection, no opponent hidden data, no rule changes.
import {
  R4_MATERIALS,
  cardLevel,
  cardRank,
  isXyz,
  materialValue,
  xyzMaterialChoice,
} from './xyz-material-policy.mjs';
const C = Object.freeze({
  astral: 45950291,
  argent: 94220427,
  photon: 65367484,
  tin: 18063928,
  goblin: 25259669,
  monk: 423585,
  kage: 94656263,
  dyna: 7409792,
  armageddon: 28985331,
  star: 24610207,
  revival: 87347365,
  zephyros: 14785765,
  instant: 1845204,
  soul: 54447022,
  call: 97077563,
  rota: 32807846,
  foolish: 81439173,
  gearAccelerator: 47030842,
  gearArmor: 923596,
  gearArsenal: 73428497,
  hero: 69757518,
});
const NORMAL = new Set([
  C.tin,
  C.goblin,
  C.monk,
  C.armageddon,
  C.star,
  13093792,
  C.zephyros,
  C.revival,
  14536035,
  7409792,
  13521194,
]);
const SPECIAL_ONLY = new Set([C.photon, C.kage]);
const seenByEngine = new WeakMap();
const num = (x) => Number(x ?? 0);
const faceup = (c) => c && Boolean(c.position & 5);
const has = (xs, id) => xs.some((c) => c.code === id);
const monster = (data, c) => Boolean(num(data[c.code]?.type) & 1);
const spell = (data, c) => Boolean(num(data[c.code]?.type) & 2);
const fusion = (data, c) => Boolean(num(data[c.code]?.type) & 0x40);
const body = (data, c) => monster(data, c) && !isXyz(data, c) && cardLevel(data, c) === 4;
const normalBody = (data, c) => body(data, c) && NORMAL.has(c.code);
const handSummonable = (data, c) =>
  body(data, c) &&
  !SPECIAL_ONLY.has(c.code) &&
  (NORMAL.has(c.code) || c.code === C.gearAccelerator);
const choice = (choices, id, action) =>
  choices.find((c) => c.code === id && c.response?.action === action)?.response ?? null;
const ownSnapshot = (engine, seat, L) => {
  const cards = (zone) => engine.query(seat, zone).filter(Boolean);
  const allOwn = cards(L.MZONE);
  return {
    own: allOwn.filter(faceup),
    allOwn,
    hand: cards(L.HAND),
    extra: cards(L.EXTRA),
    grave: cards(L.GRAVE),
    back: cards(L.SZONE),
  };
};
const extraGoal = (engine, goalId) =>
  goalId === C.hero || /^(?:Number C\d+[: ]|CXyz\b)/i.test(engine.name?.(goalId) ?? '');
// Use actual legal target descriptors (never estimate and submit an unavailable selection).
const byScore = (xs, score) =>
  xs.map((c, i) => ({ c, i, score: score(c, i) })).sort((a, b) => a.score - b.score || a.i - b.i);
function pickOne(m, R, predicate, score = () => 0) {
  if (!Array.isArray(m.selects) || m.min !== 1 || m.max !== 1) return null;
  const pick = byScore(m.selects, (c, i) => (predicate(c) ? score(c, i) : Infinity)).find((x) =>
    Number.isFinite(x.score),
  );
  return pick ? { type: R.SELECT_CARD, indicies: [pick.i] } : null;
}
function selectUnselect(m, engine, R, predicate, score, target) {
  const selectable = m.select_cards ?? [],
    selected = m.unselect_cards ?? [];
  if (!selected.every(predicate)) return null;
  const choices = engine.choices(m);
  if (selected.length >= target) {
    return (
      choices.find((c) => c.response?.type === R.SELECT_UNSELECT_CARD && c.response.index === null)
        ?.response ?? null
    );
  }
  const candidates = choices.flatMap((c) => {
    const i = c.response?.index;
    return c.response?.type === R.SELECT_UNSELECT_CARD &&
      Number.isInteger(i) &&
      i >= 0 &&
      i < selectable.length &&
      predicate(selectable[i])
      ? [{ r: c.response, i, score: score(selectable[i]) }]
      : [];
  });
  return candidates.sort((a, b) => a.score - b.score || a.i - b.i)[0]?.r ?? null;
}
function decide(engine, seat, goalId, data, api, m, s) {
  const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = api;
  const { own, allOwn, hand, extra, grave, back } = s;
  const goal = data[goalId];
  if (!goal || !isXyz(data, { code: goalId }) || !has(extra, goalId) || has(own, goalId))
    return null;
  const goalRank = cardRank(data, { code: goalId });
  const inReach = (id) =>
    has(hand, id) ||
    has(back, id) ||
    (engine.effect?.player === seat && num(engine.effect.code) === id);
  const astral = inReach(C.astral),
    argent = inReach(C.argent) && extraGoal(engine, goalId);
  const sameTypeAttr = (c) =>
    String(data[c.code]?.race) === String(goal.race) &&
    num(data[c.code]?.attribute) === num(goal.attribute);
  const fitsAstral = (c) => isXyz(data, c) && cardRank(data, c) === goalRank - 2 && sameTypeAttr(c);
  const fitsArgent = (c) =>
    isXyz(data, c) && cardRank(data, c) === goalRank - 1 && cardRank(data, c) >= 5;
  const asc = own.filter((c) => isXyz(data, c)),
    highest = Math.max(0, ...asc.map((c) => cardRank(data, c)));
  const astralReady = astral && asc.some((c) => fitsAstral(c) && cardRank(data, c) === highest);
  const argentReady = argent && asc.some(fitsArgent);
  const generic = extra
    .filter((c) => fitsAstral(c) && R4_MATERIALS[c.code] && cardRank(data, c) === 4)
    .sort((a, b) => R4_MATERIALS[a.code] - R4_MATERIALS[b.code] || a.code - b.code);
  const directR4 =
    goalRank === 4 && R4_MATERIALS[goalId] ? extra.find((c) => c.code === goalId) : null;
  const route = directR4 ?? (astral && goalRank === 6 && highest <= 4 ? generic[0] : null);
  const req = route ? R4_MATERIALS[route.code] : 0;
  const bridges = new Set(directR4 ? [goalId] : generic.map((c) => c.code));
  const bodies = own.filter((c) => body(data, c));
  const need = Math.max(0, req - bodies.length),
    free = 5 - allOwn.length;
  const spareSpells = hand.filter((c) => spell(data, c) && ![C.astral, C.argent].includes(c.code));
  const spellCopies = (id) => hand.filter((c) => c.code === id).length;
  const discardable =
    spareSpells.length > 0 || spellCopies(C.astral) > 1 || spellCopies(C.argent) > 1;
  const lv4Fusion = extra.filter((c) => fusion(data, c) && cardLevel(data, c) === 4);
  const source = num(engine.effect?.code ?? engine.activeChain?.at(-1)?.code);
  const safeLP = (n) => num(engine.lp?.[seat]) > n * 1000;
  if (m.type === M.SELECT_IDLECMD) {
    const choices = engine.choices(m),
      pick = (id, act) => choice(choices, id, act);
    const x = (id) => pick(id, I.SELECT_SPECIAL_SUMMON),
      a = (id) => pick(id, I.SELECT_ACTIVATE),
      n = (id) => pick(id, I.SELECT_SUMMON);
    const direct = x(goalId);
    if (direct) return direct;
    if (astralReady && a(C.astral)) return a(C.astral);
    if (argentReady && a(C.argent)) return a(C.argent);
    // If a valid bridge is already on our field, protect it from speculative material spending.
    // The actual Rank-Up needs to be offered; if not, retain normal fallback.
    if (astralReady || argentReady) return null;
    const offered = choices.filter(
      (c) => c.response?.action === I.SELECT_SPECIAL_SUMMON && has(extra, c.code),
    );
    // Prefer cheaper verified generic bridge when candidate offers prove it legal.
    const precursor = offered
      .filter(
        (c) =>
          (astral && highest <= cardRank(data, c) && fitsAstral(c)) || (argent && fitsArgent(c)),
      )
      .sort(
        (a, b) => (R4_MATERIALS[a.code] ?? 99) - (R4_MATERIALS[b.code] ?? 99) || a.code - b.code,
      )[0];
    if (precursor) return precursor.response;
    if (!route || !need || free <= 0) return null;
    // Dynatherium is an independent offered extender. Count it once, never again as
    // the normal or the normal-extender's target in the same access estimate.
    const dyna = has(hand, C.dyna) && !!x(C.dyna) && (engine.turn <= 1 || need === 1);
    const normals = choices.filter(
      (c) =>
        c.response?.action === I.SELECT_SUMMON &&
        has(hand, c.code) &&
        body(data, c) &&
        (!dyna || c.code !== C.dyna),
    );
    const normalIds = new Set(normals.map((c) => c.code));
    const targetHand = (id) =>
      hand.some((c) => handSummonable(data, c) && c.code !== id && (!dyna || c.code !== C.dyna)) ||
      hand.filter((c) => c.code === id && handSummonable(data, c)).length >= 2;
    const extender = (id) => normalIds.has(id) && targetHand(id);
    const monkReady = normalIds.has(C.monk) && discardable;
    const kage = has(hand, C.kage) && normals.length > 0;
    const photon = !allOwn.length && !!x(C.photon);
    const fusionReady = lv4Fusion.length > 0 && safeLP(1) && !!a(C.instant);
    const revivals = grave.filter((c) => body(data, c) && !SPECIAL_ONLY.has(c.code));
    // Do not ignore a known third body. At most one normal and one normal-trigger extender;
    // these optimistic access estimates only gate spending and never assert a legal outcome.
    const normalGain = normals.length
      ? 1 + Number(extender(C.tin) || extender(C.goblin) || monkReady) + Number(kage)
      : 0;
    const soulNeed = Math.min(need, revivals.length, free),
      soulReady = !!a(C.soul) && soulNeed > 0 && safeLP(soulNeed);
    const fieldMonk = has(own, C.monk) && discardable && a(C.monk);
    const potential =
      Number(photon) +
      normalGain +
      Number(dyna) +
      Number(fusionReady) +
      (soulReady ? soulNeed : 0) +
      Number(!!fieldMonk);
    // Ensure Photon is not stranded by a premature normal summon.
    if (photon && potential >= need) return x(C.photon);
    // Normal extender first, then additional special-summon spells. This leaves Instant Fusion
    // in hand when Tin/Goblin/Kagetokage already make all required bodies.
    if (need >= 2 && free >= 2) {
      for (const id of [C.tin, C.goblin]) if (extender(id)) return n(id);
      if (monkReady) return n(C.monk);
    }
    if (fieldMonk && need > 0) return a(C.monk);
    if (dyna && potential >= need) return x(C.dyna);
    if (normals.length && potential >= need) {
      const candidates = normals
        .filter((c) => c.code !== C.monk || discardable)
        .map((c, i) => ({ c, i, score: materialValue(data, c) }));
      const best = candidates.sort((a, b) => a.score - b.score || a.i - b.i)[0];
      if (best) return best.c.response;
    }
    // Existing HAT decks may offer an archetype extender; only use one already legal.
    if (need > 0 && has(hand, C.gearAccelerator) && x(C.gearAccelerator))
      return x(C.gearAccelerator);
    if (need > 0 && fusionReady && potential >= need) return a(C.instant);
    if (soulReady && soulNeed >= need) return a(C.soul);
    if (need > 0 && a(C.call) && revivals.length && potential + 1 >= need) return a(C.call);
    // ROTA is useful if the hand cannot normal summon or has a lone Kagetokage/Photon.
    if (a(C.rota) && !normals.length && !hand.some((c) => normalBody(data, c))) return a(C.rota);
    // Verified live engine line: Foolish -> Revival Golem only if the expected body is missing
    // and a different known body remains accessible. The actual Deck selection is still core-offered.
    if (
      a(C.foolish) &&
      !has([...own, ...hand, ...grave], C.revival) &&
      potential + 1 >= need &&
      need > 0
    )
      return a(C.foolish);
    return null;
  }
  if (m.type === M.SELECT_EFFECTYN || m.type === M.SELECT_CHAIN) {
    if (route && need > 0 && free > 0) {
      const useful = (id) =>
        (id === C.kage && has(hand, C.kage) && bodies.length > 0) ||
        ([C.goblin, C.tin].includes(id) && hand.some((c) => handSummonable(data, c))) ||
        (id === C.revival && has(grave, C.revival));
      if (m.type === M.SELECT_EFFECTYN && useful(m.code) && !engine.effectYesRepeats?.(m)) {
        return (
          engine
            .choices(m)
            .find((c) => c.response?.type === R.SELECT_EFFECTYN && c.response.yes === true)
            ?.response ?? null
        );
      }
      if (m.type === M.SELECT_CHAIN) {
        const choices = engine.choices(m);
        for (const id of [C.kage, C.tin, C.goblin, C.revival]) {
          if (!useful(id) || engine.effectYesRepeats?.({ code: id, player: seat })) continue;
          const c = choices.find(
            (c) =>
              c.code === id &&
              c.response?.type === R.SELECT_CHAIN &&
              Number.isInteger(c.response.index),
          );
          if (c) return c.response;
        }
      }
    }
    return null;
  }
  // Only for the actual Xyz-material prompt, use the same material selector as the HAT profile.
  const material = xyzMaterialChoice(engine, seat, data, api, m, bridges);
  if (material) return material.response;
  if (m.type === M.SELECT_CARD && Array.isArray(m.selects)) {
    const one = (predicate, score) => pickOne(m, R, predicate, score);
    if (source === C.astral || source === C.argent) {
      let r = one((c) => c.controller === seat && c.location === L.EXTRA && c.code === goalId);
      if (r) return r;
      // Select eligible on-field bridge, not merely a same-race card of another zone.
      return one(
        (c) =>
          c.controller === seat &&
          c.location === L.MZONE &&
          (source === C.astral ? fitsAstral(c) && cardRank(data, c) === highest : fitsArgent(c)),
        (c) => R4_MATERIALS[c.code] ?? 99,
      );
    }
    if (!route) return null;
    if (source === C.instant) {
      return one(
        (c) =>
          c.controller === seat &&
          c.location === L.EXTRA &&
          lv4Fusion.some((x) => x.code === c.code),
        (c) => materialValue(data, c),
      );
    }
    if ([C.tin, C.goblin].includes(source)) {
      return one(
        (c) => c.controller === seat && c.location === L.HAND && handSummonable(data, c),
        (c) => materialValue(data, c) + (c.code === C.dyna ? 200 : 0),
      );
    }
    if (source === C.monk) {
      // The activation cost can never spend the last reserved Rank-Up spell when another legal
      // cost exists. Search targets must be actual offered Level 4 Deck cards.
      if (m.selects.every((c) => c.controller === seat && c.location === L.HAND)) {
        return one(
          (c) =>
            spell(data, c) && (![C.astral, C.argent].includes(c.code) || spellCopies(c.code) > 1),
          (c) => ([C.astral, C.argent].includes(c.code) ? 100 : 0),
        );
      }
      return one(
        (c) => c.controller === seat && c.location === L.DECK && handSummonable(data, c),
        (c) => materialValue(data, c),
      );
    }
    if (source === C.rota) {
      return one(
        (c) => c.controller === seat && c.location === L.DECK && normalBody(data, c),
        (c) => (c.code === C.goblin ? 0 : c.code === C.armageddon ? 10 : 50),
      );
    }
    if (source === C.foolish) {
      return one((c) => c.controller === seat && c.location === L.DECK && c.code === C.revival);
    }
    if (source === C.call) {
      return one(
        (c) => c.controller === seat && c.location === L.GRAVE && body(data, c),
        (c) => materialValue(data, c),
      );
    }
    if (
      source === C.soul &&
      m.selects.every((c) => c.controller === seat && c.location === L.GRAVE)
    ) {
      // Exact one-body selection only; multi-selection handled by SELECT_UNSELECT_CARD below.
      return one(
        (c) => need > 0 && body(data, c) && safeLP(1),
        (c) => materialValue(data, c),
      );
    }
  }
  if (m.type === M.SELECT_UNSELECT_CARD && route && source === C.soul && need > 0 && safeLP(need)) {
    const ownGrave = (c) => c.controller === seat && c.location === L.GRAVE && body(data, c);
    return selectUnselect(
      m,
      engine,
      R,
      ownGrave,
      (c) => materialValue(data, c),
      Math.min(need, free),
    );
  }
  if (m.type === M.SELECT_OPTION && route && source === C.revival && need > 0) {
    // Revival Golem's legal option descriptions are engine-provided; only choose the summon
    // option when explicitly identified instead of assuming option index zero.
    const i = (m.options ?? []).findIndex((id) =>
      /special summon/i.test(engine.description?.(id) ?? ''),
    );
    if (i >= 0)
      return (
        engine
          .choices(m)
          .find((c) => c.response?.type === R.SELECT_OPTION && c.response.index === i)?.response ??
        null
      );
  }
  return null;
}
// Native Fusion/Synchro goals: choose only the exact legal target already offered
// by the core. No speculative activation, tuner cost, or material reconstruction.
const NATIVE_FUSION_OUTLETS = new Set([
  24094653, 45906428, 37630732, 33550694, 48130397, 71490127, 3659803, 12071500, 94820406, 1845204,
  54283059,
]);
function nativeGoalChoice(engine, seat, goalId, data, api, m, s) {
  const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = api;
  const type = Number(data[goalId]?.type ?? 0),
    fusion = Boolean(type & 0x40),
    synchro = Boolean(type & 0x2000);
  if (
    (!fusion && !synchro) ||
    !s.extra.some((c) => c.code === goalId) ||
    s.own.some((c) => c.code === goalId)
  )
    return null;
  if (m.type === M.SELECT_IDLECMD) {
    return (
      engine
        .choices(m)
        .find(
          (c) =>
            c.code === goalId &&
            c.response?.type === R.SELECT_IDLECMD &&
            c.response.action === I.SELECT_SPECIAL_SUMMON,
        )?.response ?? null
    );
  }
  if (
    fusion &&
    m.type === M.SELECT_CARD &&
    m.min === 1 &&
    m.max === 1 &&
    engine.selectionHint === 509 &&
    engine.effect?.player === seat &&
    NATIVE_FUSION_OUTLETS.has(engine.effect.code) &&
    Array.isArray(m.selects)
  ) {
    const i = m.selects.findIndex(
      (c) => c.controller === seat && c.location === L.EXTRA && c.code === goalId,
    );
    return i >= 0 ? { type: R.SELECT_CARD, indicies: [i] } : null;
  }
  return null;
}
export function goalChoice(engine, seat, goalId, data, api) {
  const pending = engine.pending;
  if (!pending || pending.player !== seat || !goalId) return null;
  const read = () => {
    const m = engine.promptView?.(pending) ?? pending,
      s = ownSnapshot(engine, seat, api.OcgLocation);
    const pick =
      nativeGoalChoice(engine, seat, goalId, data, api, m, s) ??
      decide(engine, seat, goalId, data, api, m, s);
    if (!pick) return null;
    // Scope all custom decisions to this turn, with a repeat guard. For dynamic selections,
    // include physical offered/selected slots so valid sequential picks are not suppressed.
    let memory = seenByEngine.get(engine);
    if (!memory || memory.turn !== engine.turn)
      seenByEngine.set(engine, (memory = { turn: engine.turn, seen: new Set() }));
    const address = (c) => [c.controller, c.location, c.sequence];
    const key = JSON.stringify([
      goalId,
      engine.phase,
      m.type,
      pick,
      s.own.map((c) => [c.code, c.sequence, c.position]),
      s.hand.map((c) => c.code).sort(),
      s.grave.map((c) => c.code).sort(),
      m.selects?.map(address),
      m.select_cards?.map(address),
      m.unselect_cards?.map(address),
      m.summons?.map(address),
      m.special_summons?.map(address),
      m.activates?.map(address),
      engine.selectionHint,
      engine.materialSubject,
      engine.effect?.code,
    ]);
    if (memory.seen.has(key)) return null;
    memory.seen.add(key);
    return pick;
  };
  return typeof engine.viewedBy === 'function' ? engine.viewedBy(seat, read) : read();
}
