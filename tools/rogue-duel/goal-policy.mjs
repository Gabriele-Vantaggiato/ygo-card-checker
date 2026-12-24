// Optional goal-seeking baseline, separate from the upstream Rogue CPU.
// Never invent a core response: only choose an offered idle/effect action or
// a single offered material/target in the explicit Rank-Up selection.
const ASTRAL = 45950291,
  ARGENT = 94220427;
export function goalChoice(engine, seat, goalId, data, api) {
  const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L, SelectIdleCMDAction: I } = api,
    m = engine.pending;
  if (!m || m.player !== seat || !goalId) return null;
  const goal = data[goalId];
  if (!goal || !(goal.type & 0x800000)) return null;
  const extra = engine.query(seat, L.EXTRA).filter(Boolean);
  if (!extra.some((c) => c.code === goalId)) return null;
  const own = engine.query(seat, L.MZONE).filter(Boolean),
    hand = engine.query(seat, L.HAND).filter(Boolean),
    back = engine.query(seat, L.SZONE).filter(Boolean);
  const inReach = (id) => [...hand, ...back].some((c) => c.code === id);
  const xyz = (c) => !!(data[c.code]?.type & 0x800000);
  const rank = (c) => Number(c.rank ?? data[c.code]?.level ?? 0) & 255;
  const goalRank = Number(goal.level) & 255;
  const fitsAstral = (c) =>
    xyz(c) &&
    rank(c) === goalRank - 2 &&
    String(data[c.code]?.race) === String(goal.race) &&
    data[c.code]?.attribute === goal.attribute;
  const fitsArgent = (c) => xyz(c) && rank(c) === goalRank - 1 && rank(c) >= 5;
  const asc = own.filter((c) => c.position & 5 && xyz(c)),
    highest = Math.max(0, ...asc.map(rank));
  const astralReady = asc.some((c) => fitsAstral(c) && rank(c) === highest),
    argentReady = asc.some(fitsArgent);
  if (m.type === M.SELECT_IDLECMD) {
    const choices = engine.choices(),
      pick = (id, act) =>
        choices.find((c) => c.code === id && c.response?.action === act)?.response;
    const direct = pick(goalId, I.SELECT_SPECIAL_SUMMON);
    if (direct) return direct;
    if (astralReady && pick(ASTRAL, I.SELECT_ACTIVATE)) return pick(ASTRAL, I.SELECT_ACTIVATE);
    if (argentReady && pick(ARGENT, I.SELECT_ACTIVATE)) return pick(ARGENT, I.SELECT_ACTIVATE);
    if (inReach(ASTRAL) || inReach(ARGENT)) {
      const precursor = choices.find(
        (c) =>
          c.response?.action === I.SELECT_SPECIAL_SUMMON &&
          extra.some((x) => x.code === c.code) &&
          ((inReach(ASTRAL) && fitsAstral({ code: c.code })) ||
            (inReach(ARGENT) && fitsArgent({ code: c.code }))),
      );
      if (precursor) return precursor.response;
    }
    // Start the known generic rank-4 route only with Astral available and a matching rank-4 Extra.
    if (inReach(ASTRAL) && goalRank === 6 && extra.some(fitsAstral)) {
      const bodies = own.filter(
        (c) => c.position & 5 && !xyz(c) && Number(c.level ?? data[c.code]?.level) === 4,
      ).length;
      if (!bodies && pick(65367484, I.SELECT_SPECIAL_SUMMON) && m.summons?.length)
        return pick(65367484, I.SELECT_SPECIAL_SUMMON);
      if (bodies < 2) {
        for (const id of [18063928, 25259669])
          if (
            pick(id, I.SELECT_SUMMON) &&
            hand.some(
              (c) =>
                c.code !== id &&
                data[c.code]?.level === 4 &&
                ![65367484, 94656263].includes(c.code),
            )
          )
            return pick(id, I.SELECT_SUMMON);
        if (bodies === 1) {
          const summon = choices.find(
            (c) => c.response?.action === I.SELECT_SUMMON && data[c.code]?.level === 4,
          );
          if (summon) return summon.response;
        }
        if (
          bodies === 1 &&
          extra.some((c) => c.code === 54541900) &&
          pick(1845204, I.SELECT_ACTIVATE)
        )
          return pick(1845204, I.SELECT_ACTIVATE);
      }
    }
  }
  if (m.type === M.SELECT_CARD && m.min === 1 && m.max === 1 && Array.isArray(m.selects)) {
    const source = Number(engine.effect?.code ?? engine.activeChain?.at(-1)?.code ?? 0);
    if (source === ASTRAL || source === ARGENT) {
      let i = m.selects.findIndex((c) => c.code === goalId && c.controller === seat);
      if (i < 0)
        i = m.selects.findIndex(
          (c) => c.controller === seat && (source === ASTRAL ? fitsAstral(c) : fitsArgent(c)),
        );
      if (i >= 0) return { type: R.SELECT_CARD, indicies: [i] };
    }
    if (source === 1845204 && inReach(ASTRAL)) {
      const i = m.selects.findIndex((c) => c.code === 54541900 && c.controller === seat);
      if (i >= 0) return { type: R.SELECT_CARD, indicies: [i] };
    }
  }
  return null;
}
