// Narrow and reusable Xyz material selector. The core offers every selection/confirm;
// never choose opponent cards, unselect a chosen card, or read hidden deck identities.
export const HINT_XYZ_MATERIAL = 513;
// Shared parsed local Lua index; only exact generic 2/3-material Level 4 procedures.
import { summonIndex } from '../../src/app/core/duel-lab/summon-index.generated.ts';
export const R4_MATERIALS = Object.freeze(
  Object.fromEntries(
    Object.entries(summonIndex)
      .filter(([, r]) => r[0] === 'xyz' && [2, 3].includes(r[1]) && r[2] === 4 && !r[3] && !r[4])
      .map(([id, r]) => [id, r[1]]),
  ),
);
const STAR = 24610207,
  PHOTON = 65367484;
const spentBodies = new Set([18063928, 25259669, 28985331, 423585, 94656263, 47030842]);
const num = (x) => Number(x ?? 0);
const ownFace = (c) => c && Boolean(c.position & 5);
export const isXyz = (data, c) => Boolean(num(data[c.code]?.type) & 0x800000);
export const cardLevel = (data, c) => num(c.level ?? data[c.code]?.level) & 255;
export const cardRank = (data, c) => num(c.rank ?? data[c.code]?.level) & 255;
// Lower is preferred as overlay: draw payoff, temporary Fusion, nonattacking Photon,
// then the spent normal summon/extension before generic stronger effects.
export function materialValue(data, c) {
  const d = data[c.code] ?? {};
  if (c.code === STAR) return -1000;
  if (num(d.type) & 0x40) return -900;
  if (c.code === PHOTON) return -700;
  if (spentBodies.has(c.code)) return -400 + Math.max(0, num(c.attack ?? d.attack)) / 100;
  if (isXyz(data, c)) return 4000 + Math.max(0, num(c.attack ?? d.attack)) / 50;
  return (
    Math.max(0, num(c.attack ?? d.attack)) / 50 + Math.max(0, num(c.defense ?? d.defense)) / 100
  );
}
export function xyzMaterialChoice(
  engine,
  seat,
  data,
  api,
  m = engine.pending,
  allowedSubjects = null,
  scoreCard = (card) => materialValue(data, card),
  procedures = null,
) {
  const { OcgMessageType: M, OcgResponseType: R, OcgLocation: L } = api;
  if (!m || m.player !== seat || engine.selectionHint !== HINT_XYZ_MATERIAL) return null;
  const subject = Number(engine.materialSubject ?? 0),
    procedure = procedures ? procedures[subject] : { required: R4_MATERIALS[subject], level: 4 },
    required = procedure?.required;
  if (
    !required ||
    (allowedSubjects && !allowedSubjects.has(subject)) ||
    !isXyz(data, { code: subject })
  )
    return null;
  const own = engine.query(seat, L.MZONE).filter(Boolean).filter(ownFace);
  const read = (c) =>
    c?.controller === seat && c.location === L.MZONE
      ? own.find(
          (field) =>
            field.sequence === c.sequence &&
            field.code === c.code &&
            !isXyz(data, field) &&
            cardLevel(data, field) === procedure.level,
        )
      : null;
  if (m.type === M.SELECT_UNSELECT_CARD) {
    const selects = m.select_cards ?? [],
      selected = m.unselect_cards ?? [],
      choices = engine.choices(m);
    if (![...selects, ...selected].every(read)) return null;
    // Null can mean cancel before the minimum. Confirm only when the actual selected count
    // reaches this known summon procedure and the core offers confirmation.
    if (selected.length >= required) {
      if (procedures && m.can_finish === false) return null;
      const confirm = choices.find(
        (c) => c.response?.type === R.SELECT_UNSELECT_CARD && c.response.index === null,
      );
      return confirm
        ? { response: confirm.response, choices, rule: 'xyz.conserve-materials.confirm' }
        : null;
    }
    const eligible = choices.flatMap((c) => {
      const i = c.response?.index;
      if (
        c.response?.type !== R.SELECT_UNSELECT_CARD ||
        !Number.isInteger(i) ||
        i < 0 ||
        i >= selects.length
      )
        return [];
      const field = read(selects[i]);
      return field ? [{ choice: c, i, score: scoreCard(field) }] : [];
    });
    const best = eligible.sort((a, b) => a.score - b.score || a.i - b.i)[0];
    return best
      ? { response: best.choice.response, choices, rule: 'xyz.conserve-materials.select' }
      : null;
  }
  if (
    m.type === M.SELECT_CARD &&
    m.min === required &&
    m.max === required &&
    Array.isArray(m.selects) &&
    m.selects.length >= required &&
    m.selects.every(read)
  ) {
    const indices = m.selects
      .map((c, i) => ({ i, score: scoreCard(read(c)) }))
      .sort((a, b) => a.score - b.score || a.i - b.i)
      .slice(0, required)
      .map((c) => c.i);
    return {
      response: { type: R.SELECT_CARD, indicies: indices },
      choices: [],
      rule: 'xyz.conserve-materials.exact',
    };
  }
  return null;
}
