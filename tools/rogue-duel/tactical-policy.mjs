// Independent, opt-in HAT tactical preferences. Inspiration: public Universal CPU
// Overhaul changelog. No third-party mod code or hidden information is consumed.
// The engine remains authoritative: decisions use only its exact offered responses.
import { hatChoice, createHatMemory } from './hat-policy.mjs';
import { xyzMaterialChoice, materialValue, isXyz } from './xyz-material-policy.mjs';
import { summonIndex } from '../../src/app/core/duel-lab/summon-index.generated.ts';

const N = Object.freeze({
  wildheart: 86188410,
  shien: 41589166,
  decree: 51452091,
  yubel: 78371393,
  incarnate: 4779091,
  nightmare: 31764700,
  metaion: 74530899,
  darkHole: 53129443,
  torrential: 53582587,
  necroGardna: 4906301,
  scrapDragon: 76774528,
  scrapBeast: 19139516,
  scrapFactory: 28388296,
  call: 97077563,
  limit: 27551,
  mezuki: 92826944,
  soulCharge: 54447022,
  grepher: 14536035,
  monk: 423585,
  oneForOne: 2295440,
  wingBlast: 63356631,
  raigekiBreak: 4178474,
  vortex: 69162969,
  reincarnation: 74848038,
  karmaCut: 71587526,
  break: 51717541,
  mektimed: 41475424,
  compulse: 94192409,
  grapha: 34230233,
  snoww: 60228941,
  broww: 79126789,
  archfiend: 99177923,
  necromancer: 56209279,
  mirage: 86197239,
  mal: 9411399,
  zephyros: 14785765,
  plague: 33420078,
  frog: 12538374,
  street: 13521194,
  dandylion: 15341821,
  spore: 11747708,
  yamato: 32339440,
  armor: 923596,
  susanowo: 75840616,
  solda: 18511599,
  laggia: 74294676,
  felgrand: 1639384,
  ophion: 91279700,
  dweller: 21044178,
  stardust: 44508094,
  garunix: 23015896,
  astral: 45950291,
  seventh: 57734012,
  argent: 94220427,
});
const H = Object.freeze({
  discard: 501,
  destroy: 502,
  banish: 503,
  grave: 504,
  hand: 505,
  deck: 507,
  summon: 509,
  faceup: 514,
  attack: 549,
  target: 551,
});
const active = (c) => c && Boolean(c.position & 5) && !c.is_disabled;
const monster = (data, c) => Boolean(Number(data[c.code]?.type ?? 0) & 1);
const atk = (data, c) => Math.max(0, Number(c.attack ?? data[c.code]?.attack ?? 0));
const def = (data, c) => Math.max(0, Number(c.defense ?? data[c.code]?.defense ?? 0));
const persistentEngines = new Set([
  N.yamato,
  N.armor,
  N.necromancer,
  N.mirage,
  N.archfiend,
  N.scrapFactory,
  N.solda,
  N.laggia,
  N.felgrand,
  N.ophion,
  N.dweller,
  N.susanowo,
  N.stardust,
]);
const graveResource = new Set([
  N.grapha,
  N.mal,
  N.zephyros,
  N.plague,
  N.frog,
  N.street,
  N.mezuki,
  N.spore,
  N.necroGardna,
]);
const ranks = new Set([N.astral, N.argent, N.seventh]);
const yubels = new Set([N.yubel, N.incarnate, N.nightmare]);
const destroyResistant = new Set([N.metaion, N.solda]); // conservatively treat Solda as resistant even with no material.
const destroyPayoff = new Set([N.garunix, N.yubel, N.incarnate, N.dandylion, 68535320, 95929069]); // Fire/Ice Hand
const trapRemoval = new Map([
  [N.break, H.destroy],
  [N.mektimed, H.destroy],
  [N.raigekiBreak, H.destroy],
  [N.wingBlast, H.deck],
  [N.karmaCut, H.banish],
  [N.compulse, H.hand],
]);
const discardCost = new Set([
  N.grepher,
  N.monk,
  N.wingBlast,
  N.raigekiBreak,
  N.karmaCut,
  N.vortex,
  N.reincarnation,
]);
const graveSendCost = new Set([N.oneForOne]);
const revival = new Set([
  N.call,
  N.limit,
  N.mezuki,
  N.soulCharge,
  N.scrapDragon,
  56746202,
  82012319,
]);
const genericProcedures = Object.freeze(
  Object.fromEntries(
    Object.entries(summonIndex)
      .filter(
        ([, r]) =>
          r[0] === 'xyz' && [2, 3].includes(r[1]) && r[2] >= 1 && r[2] <= 12 && !r[3] && !r[4],
      )
      .map(([id, r]) => [id, { required: r[1], level: r[2] }]),
  ),
);
export function createTacticalMemory(replayRules = false) {
  const hat = createHatMemory();
  return { hat, turn: null, seen: new Set(), interventions: hat.interventions, replayRules };
}
function state(engine, seat, L) {
  const q = (p, l) => engine.query(p, l).filter(Boolean);
  const ownAll = q(seat, L.MZONE),
    own = ownAll.filter((c) => c.position & 5);
  const foeAll = q(1 - seat, L.MZONE),
    foe = foeAll.filter((c) => c.position & 5);
  const foeBack = q(1 - seat, L.SZONE);
  return {
    ownAll,
    own,
    hand: q(seat, L.HAND),
    grave: q(seat, L.GRAVE),
    extra: q(seat, L.EXTRA),
    back: q(seat, L.SZONE),
    foeAll,
    foe,
    foeBack,
    visibleBack: foeBack.filter((c) => c.position & 5),
  };
}
function fieldWorth(data, c) {
  if (!c || !c.code) return 1;
  return (
    1 +
    Math.max(atk(data, c), def(data, c)) / 2000 +
    (active(c) && persistentEngines.has(c.code) ? 2 : 0)
  );
}
function pickFrom(choices, type, action, index) {
  return (
    choices.find(
      (c) =>
        c.response?.type === type && c.response.action === action && c.response.index === index,
    )?.response ?? null
  );
}
function result(response, rule) {
  return response ? { response, rule } : null;
}
function publicEnemy(s, c, L) {
  if (c.location === L.MZONE) return s.foe.find((x) => x.sequence === c.sequence);
  if (c.location === L.SZONE) return s.visibleBack.find((x) => x.sequence === c.sequence);
  return null;
}
function canDestroy(c) {
  return !(
    active(c) &&
    (destroyResistant.has(c.code) || destroyPayoff.has(c.code) || yubels.has(c.code))
  );
}
function bodyValue(data, c) {
  // Higher is useful to recover now; strong battle stats plus reusable field engines.
  return (
    Math.max(atk(data, c), def(data, c)) / 100 +
    (persistentEngines.has(c.code) ? 25 : 0) +
    (c.code === N.grapha ? 8 : 0)
  );
}
function costValue(data, c, s, source) {
  // Do not reward Dark World on a discard cost. Only effects that work from the GY
  // or trigger on any GY send are counted; preserve singleton key resources.
  const copies = s.hand.filter((x) => x.code === c.code).length;
  let v = monster(data, c) ? 15 + bodyValue(data, c) * 0.4 : 20;
  if (copies > 1) v -= 10;
  if (graveResource.has(c.code)) v -= 22;
  if (c.code === N.dandylion) v -= 30;
  if (c.code === N.grapha && s.grave.some((x) => x.code === N.grapha)) v += 15;
  if (ranks.has(c.code) && copies === 1) v += 30;
  if (persistentEngines.has(c.code) && copies === 1) v += 15;
  // A discard cost may pay off Atlanteans only when activating a WATER monster;
  // none of these fixed cost sources is WATER. Likewise Snoww/Broww do not trigger here.
  if ([N.snoww, N.broww].includes(c.code) && copies === 1) v += 20;
  if (source === N.grepher && c.code === N.mal) v -= 15;
  return v;
}
function chooseOne(m, api, indices, rule) {
  if (!indices.length) return null;
  indices.sort((a, b) => b.score - a.score || a.i - b.i);
  const best = indices[0];
  return { response: { type: api.OcgResponseType.SELECT_CARD, indicies: [best.i] }, rule };
}
function selection(engine, m, seat, data, api, s) {
  const L = api.OcgLocation;
  if (m.min !== 1 || m.max !== 1 || !Array.isArray(m.selects) || m.selects.length < 2) return null;
  const source = engine.effect?.player === seat ? Number(engine.effect.code) : 0;
  const hint = Number(engine.selectionHint);
  const raw = m.selects;
  if (trapRemoval.get(source) === hint) {
    // All offered targets must be board addresses; no cost/own-tribute prompts.
    if (!raw.every((c) => [L.MZONE, L.SZONE].includes(c.location))) return null;
    if (
      s.visibleBack.some((c) => active(c) && c.code === N.decree) ||
      s.back.some((c) => active(c) && c.code === N.decree)
    )
      return null;
    const visible = raw.flatMap((c, i) => {
      if (c.controller !== 1 - seat) return [];
      const live = publicEnemy(s, c, L);
      if (!live) {
        // Hidden cards are legal addresses but never inspected for name/stats.
        return [{ i, score: 1, hidden: true }];
      }
      if (active(live) && [N.wildheart, N.shien].includes(live.code)) return [];
      if (hint === H.destroy && !canDestroy(live)) return [];
      return [
        { i, score: fieldWorth(data, live) + (hint === H.hand && isXyz(data, live) ? 1 : 0) },
      ];
    });
    // Prefer a live public target; if all visible options are immune/protected,
    // a legal face-down alternative may be chosen, but never by hidden identity.
    if (!visible.length) return null;
    if (
      visible.every((x) => x.hidden) &&
      !raw.some((c) => {
        const live = c.controller === 1 - seat && publicEnemy(s, c, L);
        return (
          live &&
          active(live) &&
          ([N.wildheart, N.shien].includes(live.code) || (hint === H.destroy && !canDestroy(live)))
        );
      })
    )
      return null;
    return chooseOne(m, api, visible, 'tactical.target-effective-removal');
  }
  if (
    (hint === H.discard && discardCost.has(source)) ||
    (hint === H.grave && graveSendCost.has(source))
  ) {
    if (!raw.every((c) => c.controller === seat && c.location === L.HAND && c.code > 0))
      return null;
    const ranked = raw.map((c, i) => ({ i, score: -costValue(data, c, s, source) }));
    return chooseOne(m, api, ranked, 'tactical.cost-preserve-engine');
  }
  if (
    source === N.break &&
    hint === H.banish &&
    raw.every((c) => c.controller === seat && c.location === L.GRAVE)
  ) {
    const eligible = raw.flatMap((c, i) =>
      [N.archfiend, N.necromancer, N.mirage].includes(c.code) ? [] : [{ i, score: 0 }],
    );
    if (eligible.length && eligible.length !== raw.length)
      return chooseOne(m, api, eligible, 'tactical.keep-infernity-revival');
  }
  if (
    revival.has(source) &&
    [H.summon, H.target].includes(hint) &&
    raw.every(
      (c) => c.controller === seat && c.location === L.GRAVE && c.code > 0 && monster(data, c),
    )
  ) {
    const ranked = raw.map((c, i) => {
      let score = bodyValue(data, c);
      if (
        source === N.limit &&
        [...s.grave, ...s.hand].some((x) => x.code === N.incarnate) &&
        c.code === N.yubel
      )
        score += 60;
      return { i, score };
    });
    return chooseOne(m, api, ranked, 'tactical.revive-resource-engine');
  }
  if (
    source === N.scrapDragon &&
    hint === H.destroy &&
    raw.every((c) => c.controller === seat && [L.MZONE, L.SZONE].includes(c.location))
  ) {
    const ranked = raw.flatMap((c, i) => {
      const live = (c.location === L.MZONE ? s.ownAll : s.back).find(
        (x) => x.sequence === c.sequence,
      );
      if (!live) return [];
      return [
        {
          i,
          score:
            -fieldWorth(data, live) +
            (live.code === N.scrapBeast &&
            s.back.some((x) => active(x) && x.code === N.scrapFactory)
              ? 10
              : 0),
        },
      ];
    });
    return chooseOne(m, api, ranked, 'tactical.scrap-cost-preserve-engine');
  }
  // Exact attack-target prompt and already declared attacker; do not make a new attack.
  if (
    hint === H.attack &&
    engine.attacker?.player === seat &&
    raw.every((c) => c.controller === 1 - seat && c.location === L.MZONE)
  ) {
    const a = s.own.find((c) => c.sequence === engine.attacker.sequence);
    if (!active(a) || !(a.position & 1) || a.code !== N.nightmare) return null;
    const targets = raw.flatMap((c, i) => {
      const live = publicEnemy(s, c, L);
      return active(live) && atk(data, live) > 0 ? [{ i, score: atk(data, live) }] : [];
    });
    return chooseOne(m, api, targets, 'tactical.yubel-attack-payoff');
  }
  return null;
}
function chooseDecision(engine, seat, data, api, m, s, replayRules) {
  const {
    OcgMessageType: M,
    OcgResponseType: R,
    SelectIdleCMDAction: I,
    SelectBattleCMDAction: B,
  } = api;
  if (m.type === M.SELECT_CARD) {
    const d = selection(engine, m, seat, data, api, s);
    if (d) return d;
  }
  // Higher-rank generic material prompts are also exact; typed/specific/variable procedures fall back.
  if ([M.SELECT_CARD, M.SELECT_UNSELECT_CARD].includes(m.type)) {
    const d = xyzMaterialChoice(
      engine,
      seat,
      data,
      api,
      m,
      null,
      (c) => {
        const base = materialValue(data, c);
        return (
          base +
          (active(c) && persistentEngines.has(c.code) ? 180 : 0) +
          (graveResource.has(c.code) ? 45 : 0)
        );
      },
      genericProcedures,
    );
    if (d) return { ...d, rule: 'tactical.' + d.rule };
  }
  if (![M.SELECT_POSITION, M.SELECT_IDLECMD, M.SELECT_CHAIN, M.SELECT_BATTLECMD].includes(m.type))
    return null;
  const choices = engine.choices(m);
  if (m.type === M.SELECT_POSITION) {
    if (yubels.has(m.code) || m.code === N.metaion) {
      return result(
        choices.find((c) => c.response?.type === R.SELECT_POSITION && c.response.position === 1)
          ?.response,
        'tactical.effect-attack-position',
      );
    }
    return null;
  }
  if (m.type === M.SELECT_IDLECMD || m.type === M.SELECT_CHAIN) {
    const cards = m.type === M.SELECT_IDLECMD ? (m.activates ?? []) : (m.selects ?? []);
    // Replay-inspired conservative passes: decline only when pass is actually offered
    // and there is no other legal chain activation being discarded by this choice.
    if (
      replayRules &&
      m.type === M.SELECT_CHAIN &&
      cards.length === 1 &&
      cards[0].controller === seat
    ) {
      const pass = choices.find(
        (c) => c.response?.type === R.SELECT_CHAIN && c.response.index === null,
      )?.response;
      const last = engine.activeChain?.at(-1);
      const lp = Number(engine.lp?.[seat] ?? 0);
      // HAT: Judgment is forbidden. Save costly legal negates on isolated small burn when LP is high.
      const fixedBurn = new Map([
        [19523799, 800],
        [46918794, 1000],
      ]);
      const damage = last?.player === 1 - seat ? fixedBurn.get(last.code) : undefined;
      if (
        pass &&
        [77538567, 77414722].includes(cards[0].code) &&
        engine.activeChain?.length === 1 &&
        damage !== undefined &&
        lp >= Math.max(4000, 4 * damage)
      )
        return result(pass, 'tactical.replay-save-costly-negate');
      // When the engine has already observed an attack-stopping effect resolved for
      // our side during the opponent's attack, Shrink is unnecessary to protect LP/monsters.
      if (
        pass &&
        cards[0].code === 55713623 &&
        engine.player !== seat &&
        engine.battleProtected?.[seat] === true &&
        engine.attackCard?.controller === 1 - seat &&
        engine.attackTarget == null &&
        s.ownAll.length === 0
      )
        return result(pass, 'tactical.replay-save-shrink');
    }
    const offeredActivation = (id) => {
      const index = cards.findIndex(
        (c) =>
          c.code === id &&
          (c.controller === undefined || c.controller === seat) &&
          Number(c.client_mode ?? 0) !== 2,
      );
      if (index < 0) return null;
      return m.type === M.SELECT_IDLECMD
        ? pickFrom(choices, R.SELECT_IDLECMD, I.SELECT_ACTIVATE, index)
        : pickFrom(choices, R.SELECT_CHAIN, undefined, index);
    };
    // Net board gain is intentionally conservative: all enemy monsters visible,
    // at least two vulnerable bodies and no destruction-payoff cards. Never guess a set monster.
    const allFoesKnown = s.foe.length === s.foeAll.length;
    const cleanWipe =
      allFoesKnown &&
      s.foe.length >= 2 &&
      s.foe.every(canDestroy) &&
      s.ownAll.length === s.own.length &&
      s.foe.reduce((v, c) => v + fieldWorth(data, c), 0) >=
        s.own.reduce((v, c) => v + fieldWorth(data, c), 0) + 3;
    if (cleanWipe) {
      const id = m.type === M.SELECT_IDLECMD ? N.darkHole : N.torrential;
      if (engine.player !== seat || m.type === M.SELECT_IDLECMD) {
        const d = result(offeredActivation(id), 'tactical.wipe-net-value');
        if (d) return d;
      }
    }
    if (
      m.type === M.SELECT_IDLECMD &&
      s.ownAll.length === 0 &&
      s.grave.some((c) => c.code === N.mezuki)
    ) {
      const d = result(offeredActivation(N.mezuki), 'tactical.recovery-before-normal');
      if (d) return d;
    }
    if (
      m.type === M.SELECT_CHAIN &&
      engine.player !== seat &&
      engine.attackCard?.controller === 1 - seat &&
      engine.attackTarget == null &&
      !s.ownAll.length
    ) {
      const attacker = s.foe.find((c) => c.sequence === engine.attackCard.sequence);
      const lp = Number(engine.lp?.[seat] ?? 0);
      if (
        active(attacker) &&
        lp > 0 &&
        atk(data, attacker) >= lp &&
        !engine.effectYesRepeats?.({ code: N.necroGardna, player: seat })
      ) {
        return result(offeredActivation(N.necroGardna), 'tactical.prevent-visible-lethal');
      }
    }
  }
  if (m.type === M.SELECT_BATTLECMD && B && engine.player === seat && s.foeAll.length > 0) {
    // Known Yubel/Metaion battle payoff; only choose the offered attack when there
    // is a face-up target, no opposing hidden backrow, and the effect is live.
    if (
      s.foe.length === s.foeAll.length &&
      !s.foeBack.some((c) => !(c.position & 5)) &&
      !engine.battleProtected?.[1 - seat]
    ) {
      const matches = (m.attacks ?? [])
        .flatMap((c, i) => {
          const a = s.own.find((x) => x.sequence === c.sequence);
          if (
            !active(a) ||
            !(a.position & 1) ||
            ![N.nightmare, N.metaion].includes(a.code) ||
            engine.attackWasCancelled?.(seat, c)
          )
            return [];
          const best = Math.max(0, ...s.foe.map((x) => atk(data, x)));
          const score =
            a.code === N.nightmare
              ? best
              : Math.max(0, s.foe.length * 350 - (s.own.length - 1) * 500);
          return score > 0 ? [{ i, score }] : [];
        })
        .sort((a, b) => b.score - a.score || a.i - b.i);
      if (matches.length) {
        return result(
          pickFrom(choices, R.SELECT_BATTLECMD, B.SELECT_BATTLE, matches[0].i),
          'tactical.battle-effect-payoff',
        );
      }
    }
  }
  return null;
}
function observedKey(engine, m, s, d) {
  const identities = (xs) => xs.map((c) => [c.code, c.sequence, c.position, c.is_disabled]);
  const locations = (xs = []) => xs.map((c) => [c.controller, c.location, c.sequence]);
  return JSON.stringify([
    engine.turn,
    engine.phase,
    m.type,
    d.rule,
    d.response,
    identities(s.own),
    identities(s.foe),
    identities(s.hand),
    identities(s.grave),
    identities(s.back),
    identities(s.visibleBack),
    s.foeAll.length,
    s.foeBack.length,
    engine.selectionHint,
    engine.materialSubject,
    engine.effect?.code,
    locations(m.selects),
    locations(m.select_cards),
    locations(m.unselect_cards),
    engine.activeChain?.length,
  ]);
}
export function tacticalChoice(engine, seat, data, api, memory) {
  const pending = engine.pending;
  if (
    !pending ||
    pending.player !== seat ||
    ![
      api.OcgMessageType.SELECT_CARD,
      api.OcgMessageType.SELECT_UNSELECT_CARD,
      api.OcgMessageType.SELECT_POSITION,
      api.OcgMessageType.SELECT_IDLECMD,
      api.OcgMessageType.SELECT_CHAIN,
      api.OcgMessageType.SELECT_BATTLECMD,
    ].includes(pending.type)
  )
    return hatChoice(engine, seat, data, api, memory.hat);
  if (memory.turn !== engine.turn) {
    memory.turn = engine.turn;
    memory.seen.clear();
  }
  const read = () => {
    const m = engine.promptView?.(pending) ?? pending;
    const s = state(engine, seat, api.OcgLocation);
    const d = chooseDecision(engine, seat, data, api, m, s, memory.replayRules);
    if (!d) return null;
    const key = observedKey(engine, m, s, d);
    if (memory.seen.has(key)) return null;
    memory.seen.add(key);
    memory.interventions[d.rule] = (memory.interventions[d.rule] ?? 0) + 1;
    return { response: d.response, rule: d.rule };
  };
  const d = typeof engine.viewedBy === 'function' ? engine.viewedBy(seat, read) : read();
  return d ?? hatChoice(engine, seat, data, api, memory.hat);
}
