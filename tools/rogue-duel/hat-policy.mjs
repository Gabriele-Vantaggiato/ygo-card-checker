// HAT-specific first vertical. The installed EDOPro core decides legality.
// All custom picks are restricted to the acting seat's offered actions / exact one-card prompts.
// Never inspect the opponent's hand, deck, or identity/stats of a face-down card.
import { xyzMaterialChoice } from './xyz-material-policy.mjs';
const C = Object.freeze({
  photon: 65367484,
  tin: 18063928,
  goblin: 25259669,
  kage: 94656263,
  accelerator: 47030842,
  armor: 923596,
  arsenal: 73428497,
  gearGigant: 28912357,
  gearMk: 1045143,
  yamato: 32339440,
  susanowo: 75840616,
  archfiend: 99177923,
  necromancer: 56209279,
  mirage: 86197239,
  ark: 48739166,
  dweller: 21044178,
  cowboy: 12014404,
  maestroke: 25341652,
  blackship: 51735257,
  bigEye: 80117527,
  draco: 22110647,
  felgrand: 1639384,
  ophion: 91279700,
  beast: 33198837,
  barkion: 2956282,
  stardust: 44508094,
  armades: 88033975,
  ragnazero: 94380860,
  veiler: 97268402,
  breakthrough: 78474168,
  fiendish: 50078509,
});
// Live GY effects and known GY-centric engines (not a complete matchup classifier).
const GRAVE_PAYOFF = new Set([
  C.archfiend,
  C.necromancer,
  C.mirage,
  13521194,
  69293721,
  33420078,
  9411399,
  11747708,
  59251766,
  5818294,
  69723159,
  88940154,
  72714392,
  92826944,
  34230233,
]);
const CONTROL = new Set([C.felgrand, C.ophion, C.beast, C.barkion, C.stardust]);
const DANGEROUS = new Set([
  C.archfiend,
  C.necromancer,
  C.armor,
  C.arsenal,
  C.yamato,
  C.gearGigant,
  C.susanowo,
  C.ark,
  C.bigEye,
  C.felgrand,
  C.ophion,
  21954587,
  91812341,
  45803070,
  423585,
  34086406,
  85103922,
  76774528,
]);
const DARK_WORLD = new Set([34230233, 60228941, 78004197, 25847467, 32619583]);
const EXTRA_TYPES = 0x40 | 0x2000 | 0x800000 | 0x4000000;
const FACEUP = 5;
const number = (v) => Number(v ?? 0);
const ownFace = (c) => c && Boolean(c.position & FACEUP);
const xyz = (data, c) => Boolean(number(data[c.code]?.type) & 0x800000);
const monster = (data, c) => Boolean(number(data[c.code]?.type) & 1);
const level = (data, c) => number(c.level ?? data[c.code]?.level) & 255;
const rank = (data, c) => number(c.rank ?? data[c.code]?.level) & 255;
const atk = (data, c) => Math.max(0, number(c.attack ?? data[c.code]?.attack));
const def = (data, c) => Math.max(0, number(c.defense ?? data[c.code]?.defense));
const strength = (data, c) => (c.position & 1 ? atk(data, c) : def(data, c));
const gearName = (data, c) => [C.armor, C.arsenal, C.accelerator, C.gearMk].includes(c.code);
const power = (data, board) => Math.max(0, ...board.map((c) => atk(data, c)));
const count = (data, board, l) =>
  board.filter((c) => !xyz(data, c) && monster(data, c) && level(data, c) === l).length;
const cardAt = (a, id) => a.some((c) => c.code === id);
export function createHatMemory() {
  return { seen: new Set(), turn: null, interventions: {} };
}
function ownState(engine, seat, api) {
  const { OcgLocation: L } = api;
  // Query only the acting seat's own cards. Opponent's monsters are screened before any identity/stat access.
  const cards = (s, l) => engine.query(s, l).filter(Boolean);
  return {
    own: cards(seat, L.MZONE).filter(ownFace),
    allOwn: cards(seat, L.MZONE),
    hand: cards(seat, L.HAND),
    extra: cards(seat, L.EXTRA),
    grave: cards(seat, L.GRAVE),
    enemy: cards(1 - seat, L.MZONE).filter(ownFace),
    enemyGrave: cards(1 - seat, L.GRAVE),
    enemyBackCount: cards(1 - seat, L.SZONE).length,
  };
}
function choiceFor(choices, id, action) {
  return choices.find((c) => c.code === id && c.response?.action === action)?.response ?? null;
}
function validResponse(decision, choices, api, m) {
  const r = decision?.response;
  if (!r) return false;
  const { OcgResponseType: R, OcgMessageType: M } = api;
  if (m.type === M.SELECT_IDLECMD || m.type === M.SELECT_CHAIN)
    return choices.some(
      (c) =>
        c.response?.type === r.type &&
        c.response?.action === r.action &&
        c.response?.index === r.index,
    );
  if (m.type === M.SELECT_CARD)
    return (
      r.type === R.SELECT_CARD &&
      m.min === 1 &&
      m.max === 1 &&
      r.indicies?.length === 1 &&
      Number.isInteger(r.indicies[0]) &&
      r.indicies[0] >= 0 &&
      r.indicies[0] < m.selects.length
    );
  if (m.type === M.SELECT_POSITION)
    return (
      r.type === R.SELECT_POSITION &&
      [1, 2, 4, 8].includes(r.position) &&
      Boolean(m.positions & r.position)
    );
  if (m.type === M.SELECT_EFFECTYN)
    return r.type === R.SELECT_EFFECTYN && typeof r.yes === 'boolean';
  return false;
}
function decide(engine, seat, data, api, m) {
  const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = api;
  const s = ownState(engine, seat, api),
    { own, allOwn, hand, extra, grave, enemy, enemyGrave } = s;
  const choices = m.type === M.SELECT_IDLECMD || m.type === M.SELECT_CHAIN ? engine.choices(m) : [];
  const pick = (id, act, rule) => {
    const response = choiceFor(choices, id, act);
    return response ? { response, rule } : null;
  };
  const available4 = extra.some((c) => xyz(data, c) && rank(data, c) === 4),
    ready4 = count(data, own, 4);
  const ownPower = power(data, own),
    enemyPower = Math.max(0, ...enemy.map((c) => strength(data, c)));
  const graveThreat = enemyGrave.some((c) => GRAVE_PAYOFF.has(c.code) || DARK_WORLD.has(c.code));
  const lp = engine.lp ?? [];
  if (m.type === M.SELECT_IDLECMD) {
    const special = (id) =>
      choices.find((c) => c.code === id && c.response?.action === I.SELECT_SPECIAL_SUMMON);
    const x = (id, rule) => pick(id, I.SELECT_SPECIAL_SUMMON, rule);
    const a = (id, rule) => pick(id, I.SELECT_ACTIVATE, rule);
    // Preserve lethal directs; only build when additional interaction or resources are needed.
    const clearLane = enemy.length === 0 && s.enemyBackCount === 0;
    const directDamage = own
      .filter((c) => c.position & 1 && !c.is_disabled)
      .reduce((n, c) => n + atk(data, c), 0);
    const couldAttack =
      m.to_bp && clearLane && number(lp[1 - seat]) > 0 && directDamage >= number(lp[1 - seat]);
    if (couldAttack) return null;
    // Finish by Cowboy only when the exact summon / effect is offered. Position callback handles defence.
    if (number(lp[1 - seat]) > 0 && number(lp[1 - seat]) <= 800) {
      const onField = own.find((c) => c.code === C.cowboy && c.position & 4 && !c.is_disabled);
      if (onField) {
        const p = a(C.cowboy, 'finish.cowboy');
        if (p) return { ...p, choices };
      }
      if (!onField && ready4 >= 2) {
        const p = x(C.cowboy, 'finish.cowboy');
        if (p) return { ...p, choices };
      }
    }
    const opening = engine.turn <= 1 || !m.to_bp;
    if (enemyPower > ownPower && own.length >= 2) {
      if (enemy.some((c) => c.position & 1 && engine.specialSummoned?.(c))) {
        const p = x(C.ark, 'extra.ark.public-threat');
        if (p) return { ...p, choices };
      }
      const p = x(C.bigEye, 'extra.big-eye.public-threat');
      if (p) return { ...p, choices };
      // Blackship is only useful for a public eligible face-up target.
      if (enemy.some((c) => atk(data, c) <= 2100 && strength(data, c) > ownPower)) {
        const q = x(C.blackship, 'extra.blackship.public-threat');
        if (q) return { ...q, choices };
      }
      const q = x(C.maestroke, 'extra.maestroke.public-threat');
      if (q) return { ...q, choices };
    }
    if (opening && ready4 >= 2 && graveThreat && !cardAt(own, C.dweller)) {
      const p = x(C.dweller, 'extra.dweller.graveyard-pressure');
      if (p) return { ...p, choices };
    }
    // Resource engines have priority over a random generic beatstick, but don't stack duplicate bosses.
    if (own.length >= 2 && ((allOwn.every((c) => ownFace(c)) && opening) || enemy.length === 0)) {
      if (own.filter((c) => gearName(data, c)).length >= 2 && !cardAt(own, C.gearGigant)) {
        const p = x(C.gearGigant, 'extra.gear-gigant.resource');
        if (p) return { ...p, choices };
      }
      for (const id of [C.ophion, C.beast, C.felgrand, C.barkion, C.susanowo, C.stardust]) {
        if (!cardAt(own, id) && !own.some((c) => CONTROL.has(c.code) && !c.is_disabled)) {
          const p = x(id, 'extra.control.opening');
          if (p) return { ...p, choices };
        }
      }
      // Without visible graveyard pressure, don't burn two bodies on a speculative Dweller.
      // Let the upstream CPU retain the bodies or pursue its engine-specific plan.
    }
    // Use archetype-specific extensions before consuming normal summon. Both bodies are physically in hand/field;
    // no assumption about the unseen draw order or engine availability.
    const normal4 = choices.some(
      (c) => c.response?.action === I.SELECT_SUMMON && level(data, c) === 4 && !xyz(data, c),
    );
    if (available4 && !allOwn.length && normal4 && special(C.photon)) {
      const p = x(C.photon, 'rank4.photon-before-normal');
      if (p) return { ...p, choices };
    }
    if (available4 && ready4 === 0 && allOwn.length === 0) {
      const targets = hand.filter(
        (c) =>
          monster(data, c) &&
          level(data, c) === 4 &&
          !(number(data[c.code]?.type) & EXTRA_TYPES) &&
          ![C.photon, C.kage].includes(c.code),
      );
      for (const id of [C.tin, C.goblin]) {
        if (
          targets.some((h) => h.code !== id) ||
          targets.filter((h) => h.code === id).length >= 2
        ) {
          const p = pick(id, I.SELECT_SUMMON, 'rank4.normal-extender');
          if (p) return { ...p, choices };
        }
      }
    }
    if (available4 && ready4 === 1 && own.some((c) => gearName(data, c)) && allOwn.length < 5) {
      const p = x(C.accelerator, 'rank4.geargia-extension');
      if (p) return { ...p, choices };
    }
    // Do not casually spend a normal summon on a generic second body: the original policy
    // retains recovery and engine-specific lines in that uncertain state.
    if (!hand.length && cardAt(grave, C.archfiend)) {
      for (const id of [C.necromancer, C.mirage]) {
        const p = a(id, 'infernity.revive-archfiend');
        if (p) return { ...p, choices };
      }
    }
    if (!allOwn.length && !cardAt(own, C.yamato)) {
      const p = pick(C.yamato, I.SELECT_SUMMON, 'bujin.yamato-engine');
      if (p) return { ...p, choices };
    }
  }
  if (m.type === M.SELECT_CHAIN) {
    // Strictly choose only one offered action, never fabricate a chain link.
    const options = m.selects ?? [];
    const candidate = (id, rule) => {
      const index = options.findIndex((c) => c.code === id);
      if (index < 0 || engine.effectYesRepeats?.({ code: id, player: seat })) return null;
      const response = choices.find(
        (c) => c.response?.type === R.SELECT_CHAIN && c.response?.index === index,
      )?.response;
      return response ? { response, rule, choices } : null;
    };
    if (available4 && ready4 === 1 && allOwn.length < 5 && cardAt(hand, C.kage)) {
      const p = candidate(C.kage, 'rank4.kagetokage-trigger');
      if (p) return p;
    }
    const last = engine.activeChain?.at(-1);
    // The activating opponent monster must be public, visible, and a known important effect.
    if (
      last?.player === 1 - seat &&
      DANGEROUS.has(last.code) &&
      enemy.some((c) => c.code === last.code && !c.is_disabled)
    ) {
      for (const id of [C.veiler, C.breakthrough, C.fiendish]) {
        const p = candidate(id, 'interaction.negate-visible-engine');
        if (p) return p;
      }
    }
    if (engine.player !== seat && graveThreat && cardAt(own, C.dweller)) {
      const p = candidate(C.dweller, 'interaction.dweller-graveyard-pressure');
      if (p) return p;
    }
  }
  if (
    m.type === M.SELECT_EFFECTYN &&
    m.code === C.kage &&
    available4 &&
    ready4 === 1 &&
    allOwn.length < 5 &&
    cardAt(hand, C.kage) &&
    !engine.effectYesRepeats?.(m)
  )
    return {
      response: { type: R.SELECT_EFFECTYN, yes: true },
      rule: 'rank4.kagetokage-trigger',
      choices,
    };
  if (
    m.type === M.SELECT_POSITION &&
    m.code === C.cowboy &&
    m.positions & 4 &&
    number(lp[1 - seat]) > 0 &&
    number(lp[1 - seat]) <= 800
  )
    return {
      response: { type: R.SELECT_POSITION, position: 4 },
      rule: 'finish.cowboy-defence',
      choices,
    };
  if (m.type === M.SELECT_CARD && m.min === 1 && m.max === 1 && Array.isArray(m.selects)) {
    const source = number(engine.effect?.code ?? engine.activeChain?.at(-1)?.code);
    let index = -1,
      rule;
    if ([C.necromancer, C.mirage].includes(source) && !hand.length) {
      index = m.selects.findIndex(
        (c) => c.controller === seat && c.location === L.GRAVE && c.code === C.archfiend,
      );
      rule = 'infernity.target-archfiend';
    } else if (source === C.arsenal && !cardAt([...hand, ...own, ...grave], C.armor)) {
      index = m.selects.findIndex(
        (c) => c.controller === seat && c.location === L.DECK && c.code === C.armor,
      );
      rule = 'geargia.target-armor';
    } else if (
      [C.ark, C.bigEye, C.blackship, C.veiler, C.breakthrough, C.fiendish].includes(source)
    ) {
      // Match public cards by slot, not by hidden code in the raw prompt.
      const publicTargets = m.selects.flatMap((c, i) => {
        if (c.controller !== 1 - seat || c.location !== L.MZONE) return [];
        const board = enemy.find((b) => b.sequence === c.sequence);
        return board ? [{ i, board }] : [];
      });
      const last = engine.activeChain
        ?.slice()
        .reverse()
        .find((c) => c.player === 1 - seat && !c.inactive);
      if ([C.veiler, C.breakthrough, C.fiendish].includes(source) && last) {
        index = publicTargets.find((t) => t.board.code === last.code)?.i ?? -1;
        rule = 'interaction.target-activating-monster';
      } else if (
        [C.ark, C.bigEye, C.blackship].includes(source) &&
        publicTargets.length === m.selects.length
      ) {
        // No mixed zone / cost prompts; prefer removal/steal of a known threat.
        index =
          publicTargets.sort(
            (a, b) => strength(data, b.board) - strength(data, a.board) || a.i - b.i,
          )[0]?.i ?? -1;
        rule = 'extra.target-visible-threat';
      }
    }
    if (index >= 0) return { response: { type: R.SELECT_CARD, indicies: [index] }, rule, choices };
  }
  return null;
}
export function hatChoice(engine, seat, data, api, memory) {
  const pending = engine.pending;
  if (
    !pending ||
    pending.player !== seat ||
    ![
      api.OcgMessageType.SELECT_IDLECMD,
      api.OcgMessageType.SELECT_CHAIN,
      api.OcgMessageType.SELECT_EFFECTYN,
      api.OcgMessageType.SELECT_CARD,
      api.OcgMessageType.SELECT_UNSELECT_CARD,
      api.OcgMessageType.SELECT_POSITION,
    ].includes(pending.type)
  )
    return null;
  if (memory.turn !== engine.turn) {
    memory.turn = engine.turn;
    memory.seen.clear();
  }
  // Use the official knowledge mask when available. Legacy runtime still sees only allowed regions explicitly screened above.
  const read = () => {
    const m = engine.promptView?.(pending) ?? pending;
    const material = xyzMaterialChoice(engine, seat, data, api, m);
    const d = material ?? decide(engine, seat, data, api, m);
    if (!d || (!material && !validResponse(d, d.choices ?? [], api, m))) return null;
    // Each distinct rule/choice/legal prompt/state gets one intervention per turn. Fallback handles repeated prompts.
    const s = ownState(engine, seat, api);
    const k = JSON.stringify([
      engine.turn,
      engine.phase,
      d.rule,
      d.response,
      s.own.map((c) => [c.code, c.sequence, c.position, c.is_disabled]),
      s.hand.map((c) => c.code).sort(),
      s.grave.map((c) => c.code).sort(),
      s.enemy.map((c) => [c.code, c.sequence, c.position, c.is_disabled]),
      m.type,
      m.selects?.map((c) => [c.controller, c.location, c.sequence]),
      m.select_cards?.map((c) => [c.controller, c.location, c.sequence]),
      m.unselect_cards?.map((c) => [c.controller, c.location, c.sequence]),
      engine.materialSubject,
      engine.selectionHint,
      m.summons?.map((c) => c.code),
      m.special_summons?.map((c) => c.code),
    ]);
    if (memory.seen.has(k)) return null;
    memory.seen.add(k);
    memory.interventions[d.rule] = (memory.interventions[d.rule] ?? 0) + 1;
    return { response: d.response, rule: d.rule };
  };
  return typeof engine.viewedBy === 'function' ? engine.viewedBy(seat, read) : read();
}
