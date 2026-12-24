# Local CPU goal and material policy (experimental HAT)

No third-party mod code is incorporated. The original, independently implemented bridge calls the actual installed EDOPro rule engine; the new policy chooses among its own seat's legal actions. The goal-directed option and the HAT CPU profile are still separately opt-in. The upstream GOAT-tuned baseline remains the default.

## Goal planning

The shared generated Lua index identifies 41 exact generic Level 4 Xyz procedures requiring two or three materials. The material policy uses only these exact procedures and the core's Xyz-material hint (513); non-generic or unknown procedures fall back. Direct goals and compatible Rank-Up bridges are different paths: Queen Dragun Djinn (2 bodies) can reach C5; Number 57 (3 bodies) can reach Solda; Number 91 (3 bodies) can reach Atum. No special summon is fabricated.

Goal sequencing preserves the last Rank-Up spell in a selection when another legal discard is available. It prioritizes Photon Thrasher before the normal summon, legal normal extenders, Kagetokage triggers, Dynatherium (an independent body, counted once), a legal Level 4 Instant Fusion, and known GY recovery where offered. It never assumes an unseen draw or a particular deck order. Dynatherium can give the opponent a revival, so late use is restricted to the final required body; costs and interaction remain real. The estimates only prioritize decisions, not guarantee a legal line. The selector prefers Star Drawing's draw payoff, eligible Level 4 Fusions, Photon and spent effect bodies over a stronger generic body. It selects only offered physical slots, rejects opposing material, and never treats the initial null/cancel button as confirmation. The HAT profile reuses it, avoids prematurely sacrificing two bodies on an unmotivated Dweller, and narrows Geargia armor targeting when an armor is already known in hand/field/GY.

## Reproducible benchmarks on local runtime 0.2.67

From checkout root, native Node 26:

    node --import tsx tools/rogue-duel/goal-policy-test.mjs --real
    node tools/rogue-duel/cpu-test.mjs --real
    node tools/rogue-duel/cpu-test.mjs --real --seed=2024

The goal benchmark imports the *current* shared rank4Blueprint and uses the resulting decks, the same Geargia reference opponent, seeds 64 and 2024, and four alternating-seat games per goal and seed. The old independently written goal policy is retained as a test-only fixture. All strategy games completed (no caps, failures or draws); each new strategy batch repeated identically including decisions, LP and goal observations.

| Target | Upstream goal reached | Legacy goal reached | New goal reached |
|---|---:|---:|---:|
| Solda | 0/8 | 1/8 | 3/8 |
| Atum | 0/8 | 1/8 | 3/8 |
| C5 | 0/8 | 4/8 | 4/8 |
| Total | 0/24 | 6/24 | 10/24 |
| Turn 1 total | 0/24 | 2/24 | 4/24 |

Wins in those same tiny samples were 15/24, 15/24 and 19/24 respectively. Five exact fixed-opening observations (separate training, not comparison statistics) reached the requested target on turn 1 and repeated identically: Solda with Instant Fusion, Atum with Photon/Goblin/Star, Solda with Dynatherium/Photon/Armageddon, C5 with Photon/Armageddon, and direct Number 57 with Dynatherium/Photon/Armageddon. This verifies arrival of the goal in the actual engine, not the distribution of materials across all combinations or a guarantee for every indexed procedure.

The generic HAT profile's previous 24-game three-matchup/two-seed benchmark was rerun: upstream 11W/13L, prior HAT 9W/15L, updated HAT 10W/14L. All completed and repeated exactly, no caps/draws/failures. 32 profile interventions, 12 actual material-selection interventions. This improves the sampled previous HAT profile but does not outperform upstream overall. More held-out opponents and seeds are required.

## Limits

Contemporary scripts under MR2, not historically certified HAT. Goal-seeking may trade win equity for summoning a chosen boss. The benchmark does not establish a tournament win rate. Other formats require separate rules/pools/banlists and measured policy profiles. No interactive Arena files are modified. Core rule decisions remain authoritative, and unsupported choices defer to the established CPU. The shared generated TypeScript metadata loads using Node 26 native type stripping; a non-fatal MODULE_TYPELESS_PACKAGE_JSON warning can appear when started without the tsx loader.
