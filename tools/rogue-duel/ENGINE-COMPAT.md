# Experimental local engine compatibility (batch only)

**Off by default.** Do not modify the installed Rogue Duelist/EDOPro files or interactive Arena. The adapter returns a new in-memory script map only when a narrowly verified compatibility rule applies. A changed/unavailable source is skipped explicitly; engine errors remain failures. No general error suppression, fake values, card removals, or unknown-script injection.

## Independent opt-ins

- `YGOCC_HAT_ENGINE_COMPAT=on`: HAT batch chain-property compatibility for Maxx C. Applies only to runtime versions 0.2.67 and 0.2.68, exact SHA256 of installed chain.lua, constant.lua, proc_workaround.lua and c23434538.lua, and a tested deck or opponent containing Maxx C. Rejects any unknown, Pendulum, or Link card in either deck including Side. The HAT roster actually contains Timegazer and Stargazer Magician, so a format-name check alone is not sufficient. Replaces only the property collection in `get_all_triggering_properties`, skipping unsupported `CHAININFO_TRIGGERING_LSCALE`; **Link is retained**, confirmed by actual regression. No fabricated Scale value and no catch of other errors. Current/resolving/registering property sets and remaining flags stay untouched.
- `YGOCC_HAT_REDMD_MODERN=on`: independent opt-in, contemporary-errata REDMD only; NOT the 2014 card effect. If the installed runtime already contains exact REDMD script key it is never overwritten. Only known local All-in-One 3.0.19 ZIP member `cards/scripts/c88264978.lua`, raw SHA256 `4b80f8bff91f319d19be490aaa7ac9cc33f86baca07f2bc8688d103eee72d414`, can be restored. Default file is the user's locally authorized download; `YGOCC_ROGUE_MOD_ZIP` is an operator-only configuration pointing to the same verified member. ZIP is read-only, exact member capped 16KB, no mod extraction or wholesale loading, and source is not bundled or sent to site/users. It is the modern EDOPro-API script with separate named OPT counts for hand summon and revival. Legacy MDPro snapshot was intentionally not used because count-code encoding differs. Modern semantics match [Konami's current official card entry](https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=7557&ope=2&request_locale=en); it is disclosed rather than presented as historical HAT. The source loader returns null if the member is missing or differs.

`engineCompatSource()` snapshots flags and verified member in RAM and derives a fingerprint without exposing raw source to reports. CLI passes the snapshot to worker; recheck fingerprint at end and include it (plus applied/skipped script hashes) in result provenance. `applyEngineCompat({...snapshot,scripts,data,job,version})` returns `{scripts,stats}`. Do not spread the snapshot into HTTP/report outputs (contains local script source). Independent profiles keep baseline and Arena unchanged. Any deck with the compatibility opt-ins is a contemporary-rulings experimental simulation, not historical certification. The installed utility behavior is documented in [ProjectIgnis chain helper](https://github.com/ProjectIgnis/CardScripts/blob/master/chain.lua); script behavior for Maxx C in [ProjectIgnis](https://github.com/ProjectIgnis/CardScripts/blob/master/official/c23434538.lua) and modern separated count-limit flags [example official script](https://github.com/ProjectIgnis/CardScripts/blob/master/official/c16269385.lua).

## Read-only tests (installed 0.2.67)

    node tools/rogue-duel/engine-compat-test.mjs
    node tools/rogue-duel/engine-compat-maxx-test.mjs
    node tools/rogue-duel/engine-compat-redmd-test.mjs

- Five exact public failure seeds/seats from the paired HAT benchmark now reached a core-confirmed terminal winner, zero engine errors. Re-run diagnostic baseline had reproduced original transcript digests and errors before terminal state (4 CHAININFO during turns 1–4, 1 REDMD initialization at decision 0). No result classification changed.
- Controlled real Maxx C: opponent starts at five, activates Maxx C chained to Obedience Schooled (hand four), three simultaneous Beasts yield exactly one draw (hand five), independent Sandayu Xyz Summon yields exactly another (hand six). Verified with zero Lua errors and Link property left intact. Not merely suppression of the exception.
- Controlled real REDMD: Dragon Shrine sends Flamvell Guard to GY, Normal Eset, then REDMD is offered and summoned by banishing Eset; independent ignition offered same turn, select Guard from GY through actual core prompt, Guard enters field, no second ignition offered during same turn. Zero Lua errors. No assertion about pre-errata historical looping.
- Strict gating tests: opt-out original script map identity, unknown engine version skips, changed chain hash skips, Pendulum in either deck blocks chain adapter, preexisting REDMD script preserved, missing/unverified local source not injected.

This is not a blanket repair of all 476 HAT IDs without exact script key. Aliases, normal monsters, additional unsupported scripts and historical rulings need independent validation. No tournament-strength claims, no silent use of modern errata, no automatic promotion. Full paired corpus re-run required for coverage and behavioral impact.
## 0.2.68 Last Warrior regression

The same four script SHA256 values match the verified 0.2.67 sources. On 0.2.68,
the narrowly gated chain compatibility fixes the real Maxx C simultaneous summon
test (+1 draw, separate Xyz +1, zero engine errors). The REDMD opt-in remains scoped
to 0.2.67. Both installed runtimes and interactive Arena remain unchanged.

On the exact Last Warrior vs Bujin benchmark (Tactical v2 versus Rogue GOAT,
seed 64, 100 games per arm), prior 113 failed games all had the same
c23434538.lua CHAININFO error. With the opt-in adapter on: 200/200 completed,
zero errors, reference 31W/69L, cyclic variant 34W/66L. 100 matching seeds/seats.
Different runtime signatures remain separated in the learning archive; the
uncorrected rates are not combined with the corrected rates.
