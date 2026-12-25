# HAT Tactical v1 (experimental)

The public [Universal CPU Overhaul changelog v1.1.20](https://github.com/tKwNw/Rogue-Duelist-CPU-Overhaul/releases/tag/v1.1.20) and [repository documentation](https://github.com/tKwNw/Rogue-Duelist-CPU-Overhaul) describe conserving materials, practical recovery, optional effect timing and target protection (v1.1.16 specifically named Wildheart and Tenkabito Shien). All-in-One already bundles that mod. These are independently implemented YGOCC preferences, not a copy or installation of the mod, and they neither inject scripts nor change the legal engine. The HAT ruleset has no relics and does not inherit the modern-format card or summoning support of the mod.

Select `hat-tactical-v1` in the **batch** profile selector when the local bridge advertises it. It is also accepted by the registry where a profile ID is requested. The original `rogue-goat`, `hat-v1` and per-archetype strategy choices remain available. No default changes. The new profile falls back to HAT v1 and the original engine policy whenever it lacks a sufficiently exact situation.

- **Legal material conservation:** retain persistent field effects, use temporary/spent bodies, and preserve potential Graveyard engines rather than needlessly making them inaccessible as overlays. The existing selector accepts an optional exact generic Xyz procedure map across available ranks; typed or variable procedures and mixed controllers fall back. The default map remains Level 4.
- **Removal:** the named targeted Trap effects use the actual selection hint and visible enemy address; avoid unaffected Wildheart/Shien and certain destruction-protected/payoff targets. Infernity Break conserves revival pieces where possible. If a legal facedown alternative must be selected, its identity/stats are never read.
- **Cost versus effect:** the recognized hand-cost prompts prioritize reusable Graveyard cards while keeping singleton resources (e.g. Rank-Up and Snoww). Dark World effect-discard prompts are separately handled by the existing archetype profile; no cost is credited as an effect.
- **Recovery:** prioritize offered revival pieces with a live/reusable field engine (e.g. Yamato), and use an offered Mezuki revival before normal summon when the field is empty. Limit Reverse can prioritize Yubel when the next form is already known in hand/GY.
- **Battle/defense:** use the attack-position offer for Yubel effects and Metaion; a live Nightmare can prefer a visible strong opponent; direct visible lethal can prioritize Necro Gardna when offered. Dark Hole/Torrential require a clear visible board-value advantage. Unknown combat effects, additional hidden information, complex costs or mixed selectors defer to the established CPU.

Every custom action is an actual response from the core's legal choices, or an exact bounded card-selection prompt. Repeat guards prevent reusing the same custom choice in an unchanged observed state. No opposing hand, Deck or Extra Deck queries. Opposing face-down cards are never identified.

## Verification

Run the deterministic unit and existing regression suites:

```sh
node --import tsx --test tools/rogue-duel/tactical-policy.test.mjs
node --import tsx tools/rogue-duel/cpu-test.mjs
node --import tsx tools/rogue-duel/goal-policy-test.mjs
node --import tsx tools/rogue-duel/declarative-policy-test.mjs
node --import tsx --test tools/adaptive-lab/cpu-profile.test.mjs
```

All passed on 25 December 2026: 13 new cases including hidden-information sentinels, active/disabled immunity, discard cost, exact generic Rank 5 materials, explicit confirmation legality, repeated prompt fallback, no fabricated activation, recovery and battle payoff.

For a real local-engine paired development comparison:

```sh
node --import tsx tools/rogue-duel/benchmark-tactical.mjs --engine /path/to/compatible/engine --out /tmp/hat-tactical-results.json
```

This fixed benchmark compares identical physical decks under the same seeds, alternating seats and unchanged opponent CPU. Six preselected matchups, six paired slots each. The recorded test used an **adapted legacy EDOPro WASM mobile archive from the user's Library** with site metadata for 6,090 legal HAT cards and original engine scripts (not a verified native Rogue Duelist 0.2.67 installation). To avoid a known CHAININFO ABI error in that adapted engine, the fixed cohort excludes Maxx C in Main. Do not extrapolate its results to Maxx C games or tournaments.

| Tested deck / opponent | HAT v1 W/L | Tactical W/L |
|---|---:|---:|
| Synthetic Dark World / Infernity | 2/4 | 2/4 |
| Synthetic Scrap / Geargia | 3/3 | 3/3 |
| Synthetic Astral / Bujin | 5/1 | 5/1 |
| Mermail / Artifact Traptrix | 4/2 | 4/2 |
| Bujin / Madolche | 4/2 | 4/2 |
| Fire King / Lightsworn Ruler | 5/1 | 5/1 |
| **Total (36 completed pairs; 72 executions)** | **23/13** | **23/13** |

Fingerprint unchanged; zero failed/capped/missing games; 8 paired slots with differing decision transcript, 77 tactical choices (64 material, 10 recovery choices, 3 cost choices). A prior broader exploratory run on the earlier revision (20 paired slots, 40 executions) had 9 symmetric Maxx C engine-script failures and identical outcomes for the 11 completed pairs. Neither experiment demonstrates improved wins. No promotion or tournament-performance claim.

The deterministic exact-prompt rules are intentionally bounded, not a universal solver. Protection not represented by the explicit HAT rules may still require the upstream engine's decisions. Real native-engine parity and broader independent holdouts remain open.
