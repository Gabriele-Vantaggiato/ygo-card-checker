# Paired real CPU benchmark (HAT)
This is a local/offline, opt-in research harness. It never uses the bridge port, does not modify the running preview, auto-promote a policy, upload replays or predict real tournament odds.

## Run
Node 26 and an installed supported Rogue Duelist runtime. Example PowerShell:
```powershell
$env:ROGUE_DUEL_ENGINE = 'C:\Users\...\Yu-Gi-Oh! Rogue Duelist\Data\Game\0.2.67'
node tools/rogue-duel/benchmark-test.mjs
node tools/rogue-duel/benchmark.mjs --replay-deck '<local legal replay-deck.ydk>' --profile hat-v1 --baseline rogue-goat --pairs-per-cohort 100 --max-wall-ms 480000 --review --out '<local-report-prefix>'
```
`--out` writes JSON and Markdown, no directory creation. Use a private local path outside the checked-out repo for personal deck comparisons. Without it only Markdown prints. Both profiles must be registered. `--strategy hat-dark-world-v1` (or any available fixture ID in strategy-decks.fixture.mjs) replaces the replay-deck cohort with a synthetic deck, explicitly NOT a replay. Not sufficient for promotion. With no supplied replay or fixture the public Raccoon Turbo reference is used as a proxy instead. Never pass the private historical archive: the synthetic archive informed matchup coverage but cannot be replayed as exact EDOPro board.

## Method
Default full run: 200 paired slots = 400 executions (100 replay deck, 100 varied reference deck slots), pre-registered 20 matchup directions. Per matchup: 5 paired seeds x 2 alternating tested seats, for both baseline and candidate. Exact same Main/Extra/Side, seed, tested seat, limits, and unchanged opponent profile (rogue-goat). No fixed opening, no goal forcing, no sideboarding. HAT lists come from existing pool, revalidated without trimming failed cards. No failed seed is rerolled. Separate development and held-out matchup IDs/seeds; same local replay deck across splits intentionally tests unfamiliar opponents, while reference cohort uses disjoint deck IDs. This is a fixed holdout, never retune against repeated held-out measurements; register a new holdout before changing rules. Use `--split development` for iterative work, `--split holdout` once after freeze. `--pairs-per-cohort 20` with both splits is a small smoke (40 pairs/80 executions). Minimum allocation two slots per matchup, even (both seats).
- Only completed W/L/D pairs enter paired score (W=1, D=.5, L=0). Failed, capped and missing always count against coverage and stay separately shown for each arm. This is conditional on both completing; missing outcomes may bias estimates.
- Each arm runs real EDOPro/WASM batches in max two independent workers. Per duel deadline 30s, per batch <=120s, overall budget <=900s. Cancellation/timeouts marked missing, not fake losses. Report has planned vs observed execution counts, all seed/seat results and rule intervention counts.
- Uncertainty approximated by 2,000 deterministic cluster-bootstrap resamples, grouping both seats sharing the same matchup+seed. This does not account for human play, game script historical differences, deck selection uncertainty or training on holdout.
- Replay review selects one holdout pair/cohort (prefer a candidate regression, then changed outcome, then differing transcript). It re-runs both at exact seed/seat with observed-frame recorder and requires identical transcript digest/result to original. First *observed* difference of available same-decision frames reported, not causal proof. Missing windows/record errors invalidate review; report does not include raw replay traces/private hand identities.
- Engine files, reference data and policy code fingerprinted before and after. Report unchanged=false means do not use results for promotion (concurrent edits or input changes). Report includes actual installed version, node version, source deck hash (no list/card contents for local replay deck) and seed schedule. Label database fingerprint included.

## Gate
No automatic promotion. For a profile to be eligible for human review, require a real replay-deck input, unchanged fingerprints, >=100 held-out paired slots total, >=50 per cohort with >=45 complete, >=90% paired coverage overall and by cohort, positive lower bound of 95% paired score delta CI, no cohort regression >2pp, each matchup >=8 completed pairs and no regression >10pp, no increase in failed/capped games, no missing observations, and positive rule-intervention count. Development results never determine promotion. Additional legal-action regression tests and review of replay-informed candidate rules remain necessary. Gate failure preserves experimental profile; do not silently select better result from multiple candidate attempts. These criteria are operational conservative gates, not formal significance guarantees.

## Future improvement loop
1. Freeze profile and replay deck hash; start from development corpus only.
2. Find result discordances and high-frequency failure reasons; re-run sampled seed/seat with recorder, compare transcript digest. Inspect own/public known board only, avoid guessed hidden data.
3. Propose a narrowly scoped legal-choice rule. Unit-test prompt type, availability, opponent hidden-state rejection, repeat fallback and material constraints. Give rule a stable ID.
4. Evaluate candidate on same development seeds; record rule ID intervention counts, paired score, failures, caps. Never reward a rule solely for boss frequency.
5. Freeze code; execute held-out cohort once. Retain the report including unsuccessful results. If any gate fails, remain experimental and manually decide next iteration. New held-out IDs/seeds needed after inspecting holdout.


## Observed benchmark, 24 December 2026
Real EDOPro WASM 0.2.67, prior hat-v1 vs rogue-goat: 400/400 attempts, 200 paired slots, signature unchanged. 154 complete pairs, 46 engine-errors per arm on identical slots, zero capped/missing/draw. Both arms 57W/97L; paired delta 0.0 pp (95% approximate cluster interval -3.4 to +3.8 pp). Local replay deck heldout 43/50 completed, 15W/28L both; existing deck heldout 40/50 completed, baseline 18W/22L vs candidate 16W/24L, -5 pp (-17.1 to +5.6 pp). Gate retained experimental. The paired replay review reproduced original digests and outcomes for both selected slots, including one held-out Bujin/Lightsworn regression. Not tournament evidence or a claim that the strategy improved.

Five public-corpus error samples were replayed with matching transcript digests using `benchmark-diagnose.mjs <benchmark-report.json>` (reference decks only). Four reported Maxx "C" (c23434538.lua:27 and chain.lua:85, invalid CHAININFO flag) at decisions 4/8/30/112, T1 or T4. One reported REDMD (c88264978.initial_effect, CallCardFunction attempt to call an error function) at decision 0 T1, 8000/8000 LP. All occurred **before** terminal state, despite subsequent terminal winners. None can conservatively be counted as valid completed games. The diagnostic runner does not patch engine scripts/classification.

Focused opt-in synthetic strategy pilot:

    node tools/rogue-duel/benchmark-strategies.mjs --out '<local-report-prefix>'

Tests 3 legal synthetic fixture decks versus Geargia and Infernity, 4 paired slots per matchup (24 pairs, 48 executions). Baseline hat-v1 vs respective experimental strategy, opponent rogue-goat. Astral fixture records C5 appearance without forcing goal policy. Development only, not a held-out promotion gate.

Observed strategy pilot (24 Dec 2026, unchanged signature, 0.2.67): 48/48 actual executions, 24/24 completed pairs in 10.037s, zero failures/caps. Dark World: hat-v1 3/8 wins vs strategy 7/8; Scrap 5/8 vs 5/8 (one improved and one worsened pair); Astral 6/8 vs 5/8. Actual face-up C5 appearance 0/8 vs 6/8 without goalPolicy, demonstrating more targeted behavior at a possible score trade-off. This is a tiny development-only pilot. Keep all profiles experimental; do not make a tournament-strength claim or promote without the holdout gate. Dark World is worth a larger pre-registered holdout next. Astral needs balance between rank-up objective and public threats/resources.


Post-fix smoke (24 Dec 2026): 80 real executions, 38/40 completed pairs, 2 engine errors per arm, no caps or missing. Public Raccoon Turbo proxy (not private replay input); Maxx C compatibility explicitly on, REDMD modern erratum off. Baseline 16W/22L, candidate 18W/20L; no promotion. This is a separate small corpus, not directly comparable to the prior 400-execution benchmark.
