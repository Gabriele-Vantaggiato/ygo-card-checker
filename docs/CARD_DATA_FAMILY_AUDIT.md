# Card-data family audit

Checked all 14,641 unique IDs across the gate, roster, and search index. The primary archetype is an upstream editorial label, not a complete list of native rule memberships. The verified native numeric record supplies precise setcodes, and the engine's bit test expands parent families (low 12 bits identify the family; the high nibble identifies subgroup flags). No substring substitutes for that rule.

## Reported case: -Eyes Dragon

The source primary label `-Eyes Dragon` occurs on 15 cards, zero HAT; it mixes some later Odd-Eyes, Snake-Eyes, C62 and All-Eyes. No exact native set label or quoted effect reference to the bare "-Eyes Dragon" group was found. YGORD 0.2.67 base has 50 archetype descriptors, including Red-Eyes code 59 and Blue-Eyes 221, not that combined label. Therefore preserve the original label as provenance, offer explicit native families, and only show any combined textual search as a name-pattern search.

| Native label | Setcode | Total | HAT |
|---|---:|---:|---:|
| Red-Eyes | 59 | 33 | 7 |
| Odd-Eyes | 153 | 37 | 1 |
| Blue-Eyes | 221 | 21 | 5 |
| Galaxy-Eyes | 4219 | 22 | 5 |
| Galaxy-Eyes Tachyon | 12411 | 2 | 2 |

Galaxy-Eyes Tachyon is a subset of Galaxy-Eyes; do not sum these rows as if they were disjoint. Eyes Restrict is different. A name-pattern query for "-Eyes ... Dragon" finds 19 HAT names, including Azure-Eyes Silver Dragon and Googly-Eyes Drum Dragon, but those names have no equivalent shared native family. Effects referencing a family are not family membership.

## Full reconciliation
- 14,327 verified numeric cards (MDPro4 14,322, YGORD 2,122, All-in-One 8,198 overlap); 6082/6083 HAT.
- 314 missing verified facts, including Barrel Dragon 81480461. Local engine candidate 81480460 has the same name/stats, but no direct identity link for the site passcode was found; do not change IDs or treat this as an automatically verified alias.
- 616 records have cross-source numeric conflicts. Native metadata's explicit precedence is MDPro4, YGORD, All-in-One.
- 2,179 original gate records (375 HAT) differed in setcode arrays from the verified native source. Catalog and related-index regeneration now replace the legacy setcodes with the exact-ID + identical-name verified set, without unions. A verified empty array is authoritative. Where verified facts are unavailable, the prior independent BabelCDB evidence is retained, not relabeled as native.
- 1,558 primary labels have no native set fact; 572 native memberships exist without a primary label. 108 same-named editorial labels omit 895 legal native-family memberships, notably HERO, Number, Warrior, Prophecy, Cyber and Gladiator. That is why a primary-only facet cannot be advertised as complete rule-family coverage.
- 37 native engine alias fields are nonzero, including 19 HAT; these are actual sourced aliases, not guessed adjacent passcodes.
- 13,441 records have a separately matched Italian name in the dictionary; absence can mean the name is unchanged rather than missing.
- The setcode reconciliation itself changed no name, date, ban status, stats, card type, or other field. The complete 6,083-card HAT identity and max-copies vector is identical before and after. A second reconciliation changes zero records.
- Printed stat audit: excluding unknown-value encodings (-1 vs -2), 3 ATK and 17 DEF discrepancies represented 19 distinct cards. All 19 were confirmed by exact native ID plus individual official Konami TCG card-details pages; the scoped correction table records each Konami CID. Corrected gate, search and related entries, as well as export generators. Number 74: Master of Blades 16037007 is now correctly DEF 2300 ([official card details](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=10706&ope=2&request_locale=en)); no HAT ATK discrepancy was found. Roster stores no stats. Re-run records zero corrections. The 113 level/rating differences are 106 Link ratings versus printed level, and 7 special printed rank/level 0 versus runtime encoded 1/12 (F0/S0, Tzolkin/Bishbaalkin); deliberately unchanged.

## Reproduce

```sh
node tools/card-index/audit-search-families.mjs
node --import tsx tools/card-index/reconcile-catalog-setcodes.mjs
node --import tsx tools/card-index/reconcile-printed-stats.mjs
```

Add `--local` to the audit to independently read the authorized game databases. Set YGOCC_ROGUE_INSTALL to the local game Data directory if the sandbox remaps LOCALAPPDATA. The audit emits JSON with per-label omission counts and source combinations, plus exact eye-family regressions and missing facts. The reconciliation defaults to verification only; `--apply` writes only the deck-builder catalog after asserting all non-setcode fields and the entire HAT card/limit vector are unchanged. The production export uses the same helper.
