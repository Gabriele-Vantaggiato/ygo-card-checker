/** Explicit printed-stat corrections, each verified against native exact card identity and Konami's official TCG database.
 * Konami card details: https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=<cid>&ope=2&request_locale=en
 * Do not normalize Link rating or special Level/Rank 0 engine encoding into printed Level.
 */
export const PRINTED_STAT_CORRECTIONS: Readonly<
  Record<number, { name: string; cid: number; atk?: number; def?: number }>
> = {
  10602628: { name: 'Blackwing - Boreastorm the Wicked Wind', cid: 17798, def: 1200 },
  15079028: { name: 'World Soul - Carbon', cid: 15989, atk: 1200, def: 1200 },
  16037007: { name: 'Number 74: Master of Blades', cid: 10706, def: 2300 },
  21368273: { name: 'Mannadium Trisukta', cid: 19179, def: 1300 },
  26270847: { name: 'Performapal Silver Claw', cid: 11301, def: 700 },
  27134209: { name: 'Beargram, Shelled Emperor of the Forest Crown', cid: 18166, def: 2800 },
  29311166: { name: 'Assault Wyvern', cid: 12486, def: 1000 },
  41373230: { name: 'Titaniklad the Ash Dragon', cid: 15272, def: 2000 },
  44161893: { name: 'Salamangreat Zebroid X', cid: 14989, def: 1000 },
  52596406: { name: 'White Sunfish', cid: 19461, def: 1000 },
  56824871: { name: 'Infernoble Knight - Renaud', cid: 15082, def: 200 },
  64257161: { name: 'Goblin Biker Mean Merciless', cid: 19466, atk: 1400 },
  65029288: { name: 'Performapal Odd-Eyes Metal Claw', cid: 12698, def: 2000 },
  68353324: { name: 'Nimble Beaver', cid: 13256, def: 100 },
  69385019: { name: 'Mermail King - Neptabyss', cid: 20522, atk: 2400 },
  75713017: { name: 'Prometeor, the Burning Star', cid: 14652, def: 2000 },
  77313225: { name: 'Rciela, Sinister Soul of the White Forest', cid: 20218, def: 1500 },
  77754169: { name: 'Super Armored Robot Armed Black Iron "C"', cid: 13988, def: 2800 },
  86239173: { name: 'Horned Saurus', cid: 19024, def: 1800 },
};
export function correctPrintedStats<
  T extends { name: string; atk: number | null; def: number | null },
>(id: number, row: T): T {
  const correction = PRINTED_STAT_CORRECTIONS[id];
  if (correction?.name !== row.name) return row;
  return { ...row, atk: correction.atk ?? row.atk, def: correction.def ?? row.def };
}
