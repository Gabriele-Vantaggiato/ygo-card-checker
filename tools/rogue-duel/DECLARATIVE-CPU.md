# Declarative HAT CPU strategies

The batch simulator supports three experimental, explicitly selected CPU profiles:
- `hat-dark-world-v1` — effect-discard payoff, Gates/Dealings action ordering, preserve useful cards rather than paying them as costs, Grapha recycling.
- `hat-scrap-v1` — Factory, Chimera/tuner revival, Scrapstorm and Golem, useful sacrifice targets.
- `hat-astral-v1` — preserve material, choose exact rank-up bridges, hold unsupported Astral Force/Monk cost, use actual offered Xyz/rank-up targets.

These are independently authored finite strategies, inspired by the documented concept of data-driven CPU hints, not copies of a third-party overhaul. `rogue-goat` and `hat-v1` remain unchanged alternatives; this is not a new default. Deck legality and timing remain enforced by the actual EDOPro engine, not by these preferences.

## Schema and safety

`strategy-profiles.json` is a bundled allowlisted registry. Each profile has version 1, ID, label, archetype, activation, hold, selection, and plans.
- Activation: prompt (idle, chain, trigger), legal action, card IDs, source zone, priority, optional per-turn attempt limit (1–3), and predicates.
- Hold: same action/source predicates; optional actions are preserved only when a legal alternative is offered. A mandatory response is not refused. If the original baseline is already safe, it is returned unchanged and not counted as an intervention.
- Selection: matches engine source/subject, hint, and permitted scope; supports preferred/avoided IDs, strongest/weakest ordering, priority and conditions. Ordinary selection handles exactly one offered index. Xyz material handling uses the engine's exact selection and confirmation protocol. Avoid is a preference, not a legality constraint.
- Plans: ordered activation-rule references, guarded by predicates; each step is only attempted when currently offered. This is not a scripted state transition engine or search over hypothetical futures.
- Predicates: finite zones/IDs/kinds/count bounds, own turn, turn bound, and compatible highest-rank Astral availability. No code expressions or external script loading.
- Limits: 8 bundled profiles, 40 total rules per profile, 8 predicates per rule, 24 IDs per list, 8 plans and 16 steps per plan, bounded attempts per turn.
- Unknown fields, malformed conditions, invalid priorities, unknown plan references and unsupported schema versions fail validation. The registry is frozen.
- Policies examine own visible state, own hand/Extra, public opposing board and grave; never query opposing hand, Deck or Extra, or own Deck ordering. Legal own-Deck candidates are only consulted when the engine presents a search choice.
- If no declarative rule matches a legal offer, fall back to existing HAT policy then baseline. This is not a complete rules implementation. Some source/hint/event combinations are intentionally unsupported.

Native Fusion/Synchro goals also have conservative exact-offer guidance in `goal-policy.mjs`: select an actual offered own Extra goal, or exact single Fusion target offered by an allowlisted Fusion effect. It does not invent a tuner/material, simulate a hidden card, or promise any summon. Goal and win are distinct metrics.

## Verification

Run:
```sh
node tools/rogue-duel/declarative-policy-test.mjs
node tools/rogue-duel/declarative-policy-test.mjs --real
node --import tsx tools/adaptive-lab/native-planner.test.mjs --real
```

The declarative synthetic test covers malformed data, legality, order/limits, holds and passthrough, discard effect versus cost, trigger selection, material preservation, masked information and native target selection. Real regression: installed Rogue Duelist 0.2.67 engine with synthetic HAT 40/15 fixtures against Geargia, seed 64, four games per baseline/profile, each profile rerun exactly; 36 completed games, 0 failed/capped/draws and identical repeated profile results.

| Fixture | Upstream wins | Profile wins | Goal |
|---|---:|---:|---|
| Dark World | 2/4 | 3/4 | not requested |
| Scrap | 2/4 | 3/4 | not requested |
| Astral C5 | 4/4 | 2/4 | 0/4→2/4 |

Observed real decisions include 2 Chimera holds, 3 Factory trigger accepts + 2 chain activations, 10 Astral material preferences, and effect-discard versus safe banish. A separate benchmark is maintained in BENCHMARK.md; these small development samples are not independent tournament results and cannot justify automatic profile promotion.

Native fixed-opening test: five verified openings, zero runtime failures, four observed goals (Cyber Twin T7 win, Naturia Beast T9 capped, Scrap Dragon T1 win, Black Rose T13 capped); Absolute Zero not reached, capped. These explicit scenarios do not contribute a fair win rate. In particular, legal material access is not actual goal attainment or victory.
