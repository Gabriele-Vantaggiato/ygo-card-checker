# Adaptive: resource-route planning (experimental)

The planner now searches legal HAT references for compatible summon conditions and effect resources before falling back to previous anchor logic. It reads compact facts from printed PSCT intersected with structurally indexed Lua callbacks, not executable scripts. It distinguishes separate physical attribute costs and hand/GY routes, non-consuming exact/minimum grave counts, relative tribute restrictions, direct deck sends and continuous summon restrictions. The route phase does not model every card text or every legal game sequence.

Dark Simorgh is the regression example, not a bespoke card-specific blueprint. The reference route is Mist Valley Ninja with Hanzo, Transformation, separate DARK/WIND resources, Foolish Burial and Anti-Spell Fragrance. Dragunity and Heraldic Beast are separate route hypotheses without automatically adding Anti-Spell. Barrier Statue of the Stormwinds and Koa'ki Meiru Drago conflict with Simorgh's printed DARK attribute at summon time. The variant tab shows explanations, and existing paired simulation/learning remains the authority for whole-deck promotion.

## Verification, 2026-12-25

- 151 indexed cards with one or more exact facts; 19 self-summon cards with separately verified resource routes.
- 6,083-card legal catalog audit: 5,889 generated legal lists, 194 unsupported (no invented list). Existing C5, Bujin and Dark Magician regressions pass.
- Eight distinct resource/condition goals: Dark Simorgh, BLS, Lightpulsar, DAD, Judgment Dragon, Kristya, Desert Twister and Sephylon. All returned legal structural plans; these are not guaranteed combos.
- Full quality suite and production build passed. Existing bundle/style budget warnings remain.
- Exploratory real CPU benchmark on local YGORD 0.2.68 with existing opt-in HAT chain compatibility, rogue-goat on both sides, unforced goal, 8 duels per matchup, mirrored seats/seeds: Geargia, Artifact Traptrix, Mermail, Infernity, Lightsworn Ruler, Madolche. 192 scheduled duels, 144 completed, 48 engine failures. The previous Frog Monarch list earned 41/48 wins, Simorgh observed 15/48; Ninja 31/48, goal 17/48; Heraldic 28/48, goal 10/48. Ninja paired score delta -20.83pp (clustered 95% CI -39.58 to -4.17), Heraldic -27.08pp (-43.75 to -8.33). Dragunity had 48 engine exceptions: Red-Eyes Darkness Metal Dragon initial_effect; excluded, not losses. These rates are CPU-specific, not competitive tournament estimates.
- No tested route has earned competitive promotion. More relevant structural candidates are useful for exploration, but verified win-rate improvement is a separate requirement. Do not equate supported paths, anchor access, or opening proxies with deck strength.
- Reproduce: set ROGUE_DUEL_ENGINE to installed game directory, YGOCC_HAT_ENGINE_COMPAT=on, then node --import tsx tools/adaptive-lab/resource-route-benchmark.mjs. Use --quick for two paired runs against Geargia.
