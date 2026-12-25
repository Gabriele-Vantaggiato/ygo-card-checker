# Local Rogue Duelist simulation bridge

This is an experimental **full-duel**, deterministic CPU-versus-CPU backend, not a geometric hand sampler. It executes the installed Rogue Duelist EDOPro/WASM runtime through its existing MobileDuel API. No game files are modified, no replays stored, no screen capture, no AI calls, no external requests. It is not a cloud/Vercel function.

## Start

Install Rogue Duelist locally (0.2.67 verified on the development PC), and use Node 26 (verified Node 26.13.1 on Windows). From the repository root:

```powershell
node tools/rogue-duel/cli.mjs serve --port 4219
```

By default the installed runtime is discovered from %LOCALAPPDATA%/Programs/Yu-Gi-Oh! Rogue Duelist/Data/last-version.txt (fallback 0.2.66). Override with `--engine "C:\path\to\0.2.66"` or environment variable ROGUE_DUEL_ENGINE. The program binds strictly to 127.0.0.1. Allowed browser origins: https://ygo-card-checker.vercel.app, http://localhost:4200, http://localhost:4217, http://127.0.0.1:4200, http://127.0.0.1:4217. To allow one additional exact origin, use `--origin https://example.com`. Chromium may request local-network permission; authorize only your own YGOCC site. Never expose the bridge on a public port. Health uses local file checks only.

## HTTP and CLI contract

GET http://127.0.0.1:4219/health returns {ok,engineVersion,profile,cpuProfiles,trainingSupported,limitations}. Uninstalled runtime returns 503. POST /simulate requires application/json:

```json
{
  "deck": { "main": [123], "extra": [], "side": [] },
  "opponent": { "main": [456], "extra": [] },
  "games": 20,
  "seed": 42,
  "maxTurns": 80,
  "maxDecisions": 5000
}
```

Replace placeholder IDs with legal full lists (40–60 Main, up to 15 Extra and Side each). The actual YGOCC historical roster, HAT playable flag, limits and April 2014 list are enforced, including Main/Extra type and copies across Side. Side is validated but not used in simulated single game. 1–100 games; unsigned 32-bit seed; 1–200 maximum turns, 1–20000 maximum choices. Invalid request returns 400 with a descriptive error, oversize 413, wrong content type 415, unapproved Origin/Host 403, concurrent batch 429. Approved private-network preflight is supported.

Response: {status,profile,limitations,seed,games,wins,losses,draws,capped,failed,played,winRate,scoreRate,averageTurns,results}. Rates are fractions [0,1] and are null if zero completed duels; played includes wins+losses+draws only. scoreRate counts draws as half. Each result includes result, seed, testedSeat, turns, decisions, lp in seat order, opening and reason, optional error. Worker failure or timeout marks unresolved duels failed; status partial. No capped or failed games count as wins/losses. Same base seed and alternating starting seats across deck variants; first pair uses the user's exact seed, subsequent pairs add 0x9e3779b9 modulo 2^32. No external strategy sees game state.

Offline CLI uses the same JSON input:

```powershell
node tools/rogue-duel/cli.mjs simulate --input job.json --output results.json --csv results.csv
node tools/rogue-duel/test.mjs
node tools/rogue-duel/test.mjs --real
```

CLI exit code 2 on any failed duel. JSON/CSV are explicit output paths; no external uploads. Real mode tests a pair of existing bundled historical decklists (no additional downloads).

## Fidelity / licensing / verification

MR2 mode uses five initial cards each and first player draws on turn one, 8000 LP, empty passives. Engine card data and Lua are read locally from game base + all 64 card chunks. The bot uses the runtime's documented own-information CPU strategy, tuned for GOAT. This is contemporary EDOPro rules/scripts, not a pinned historical HAT Lua snapshot or proven HAT ruling implementation. The Rogue Duelist wrapper retains some utility scripts. Do not equate rates with tournament win probability.

Known incompatibility: local runtime's Maxx "C" (ID 23434538) can encounter Lua CHAININFO exceptions with contemporary scripts. A repeatable 4-game batch containing this issue was excluded entirely (4 failed, rate null). No rules are silently patched or errors suppressed; choose a legal alternative opponent for early demonstration. Other unknown inconsistencies remain possible.

Local real verification on Windows: exact Protocollo64 V1 vs Geargia, 4 completed duels (2W/2L), and vs Infernity, 4 completed (1W/3L), both batches repeated identically including decisions/LP and every initial 6/5 state; this is a tiny sample, verification of mechanism only. Bundled Geargia vs Infernity test also passed (4 actual duels, repeated identically, 2W/2L). The source was recovered into cloud storage from the original creation calls after the Windows computer disconnected; the cloud does not contain the installed Rogue engine and the real duel test has not been rerun there.

Worker has per-duel 30-second and batch 180-second watchdogs to contain blocking wasm. The installed files, core and scripts are intentionally **not redistributed, copied into the repository, bundled into the site or rehosted**. Check upstream licensing before any redistribution or packaging: [Rogue Duelist CPU design](https://github.com/Thronior/ygo-rogue-duelist/blob/main/docs/DUELING-AI.md) and [repository](https://github.com/Thronior/ygo-rogue-duelist). Upstream CPU policy documentation identifies its own licensing separately from EDOPro core (AGPL) and assets/scripts; this adapter is original glue and expects a separately installed local game.

## Format-specific CPU profiles and scenario training

The rule engine remains EDOPro under historical HAT pool/banlist and MR2. No profile changes rules, game scripts, or draw mechanics. GET health now returns **cpuProfiles** (objects with id, label, format, status) and **trainingSupported** (true only for locally verified runtimes 0.2.67 and 0.2.68).

- **rogue-goat**: unchanged upstream GOAT-tuned CPU; recommended comparison baseline. Omit cpuProfile/opponentCpuProfile to keep the old behaviour unchanged.
- **hat-v1**: opt-in experimental vertical for either seat. Includes narrowly scoped Rank 4 assembly (Photon Thrasher, Tin Goldfish/Goblindbergh, Kagetokage, Geargiaccelerator), Geargia resource targeting, Infernity recovery, select opening control Xyz/Synchros, removal prioritization, Cowboy lethal, and visible engine interruption. Unknown choices fall back to upstream. It is not a comprehensive HAT archetype solver.
- **hat-tactical-v2**: optional replay-inspired conservative cost/protection rules, keeps v1 available and does not change the default.
- **hat-tactical-v1**: opt-in HAT tactical preferences for legal materials at multiple ranks, effective targets, costs, revival and visible battle threats. Falls back to HAT v1; the development cohort did not improve wins. See [policy and evidence](TACTICAL-POLICY.md).

Example extended request (add these fields to the complete deck/opponent request shown earlier):

    "cpuProfile": "hat-v1",
    "opponentCpuProfile": "rogue-goat"

The registry is in cpu-profiles.mjs and the HAT vertical is in hat-policy.mjs. A future format needs a separate profile implementation, verified format pool/banlist, matching rule mode, and independent benchmark before enabling it. This bridge still validates _HAT only_; other format profiles are not shipped. The vertical reads its own hand, field, Extra Deck and GY plus the opponent's public face-up monsters and GY, and only the number of opposing backrow slots. It runs under the wrapper's acting-seat mask. It never uses opposing hand/deck identities or face-down monsters' identity/stats. It chooses only offered legal responses, and repeat guards defer a repeated prompt to upstream. The experimental goal-seeking baseline remains optional and takes precedence over HAT policy when enabled. Reports include cpuProfile, opponentCpuProfile, aggregate cpuInterventions (tested/opponent), and per-duel cpuRules counts.

### Fixed opening (explicit training)

    "training": { "seat": 0, "opening": [/* exactly six legal Main Deck IDs */] },
    "games": 1

Use seat 0 for six cards seen in Main Phase 1 (five + first-turn draw under MR2), seat 1 for the five cards held while the opponent has first turn. Chosen IDs must be actual physical copies from the tested player's legal Main Deck, including multiplicity. Deck order for all other cards is seeded; the opponent's deck is shuffled normally. The actual engine must observe the requested multiset on startup or the test fails before any moves. The submitted order is not guaranteed. Returns training:true, trainingOpening, results[0].openingIds and openingMatch; rates (winRate, scoreRate, goalRate) are null even when the duel completes. Never combine this biased training sample with random-opening comparison metrics. The training feature is available on the explicitly verified 0.2.67 and 0.2.68 runtimes.

Verification (Node 26, installed 0.2.67, 24 December 2026):

    node tools/rogue-duel/test.mjs --real
    node tools/rogue-duel/cpu-test.mjs --real
    node tools/rogue-duel/cpu-test.mjs --real --seed=2024
    node tools/rogue-duel/training-test.mjs --real

Two seed sets, three matchup directions, four games per direction; identical seeds/alternating seats between upstream baseline and HAT profile. HAT repeated each batch identically, including interventions, decisions and LP. All 24 baseline and all 24 HAT games completed; 0 capped, 0 failed, 0 draws. Upstream baseline 11W/13L; HAT vertical 9W/15L, 27 real custom actions (opponent upstream unaffected). This small benchmark shows the first HAT profile is functional and deterministic, **not stronger than the upstream baseline**. Default stays upstream; additional per-deck rule calibration and held-out testing are necessary. Synthetic tests also reject unknown profiles, wrong seat, duplicated prompt intervention, fabricated responses and opponent hidden information reads. Training observed both selected opening multisets exactly including duplicate card copies (6 on seat 0; 5 on seat 1); a full duel on each seat repeated identically with null rates. This validates the mechanism, not competitive strength or historically exact Lua revisions.

## Protocollo interactive endpoints

The loopback bridge also provides `POST /arena/start`, `/arena/command`, `/arena/branch`, `/arena/close`, and `/archive/duel`. Browser sends an opaque session ID and current prompt serial with an offered option ID or validated selection; raw core responses never cross HTTP. The server masks opponent hidden information, bounds sessions to two workers, expires inactive sessions, and reconstructs Time Lab branches against verified fingerprints. Set `PROTOCOLLO_ARCHIVE` or `--archive <index21.json>` for full archive access; the archive is simulated, local and never uploaded. The installed engine remains unmodified. The standard preview bridge is 4219; isolated unified development uses 4221. Advanced prompts without complete manual UI support may use a requested core hint, always separately confirmed.
