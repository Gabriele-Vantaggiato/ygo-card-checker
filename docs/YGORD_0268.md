# YGORD 0.2.68 follow-up

Source: [0.2.68 official release](https://github.com/Thronior/ygo-rogue-duelist/releases/tag/v0.2.68) and [tag comparison](https://github.com/Thronior/ygo-rogue-duelist/compare/v0.2.67...v0.2.68).

- Search: alternatives in a row use OR; different rows use AND, including exact Level/Rank/Link alongside min/max. Legacy single query values remain valid. Adaptive retains Main/Extra separation.
- Training: 42 upstream YDKs were checked initially against the YGOCC HAT eligibility/banlist. Four passed both full browser catalogue and bridge validation. Original community creator and source list are recorded in training-opponents.ts; these are practice matchups, not historical tournament examples. The original 400-list corpus remains unchanged for generation/recommendation.
- Native runtime compatibility: 0.2.68 exact physical opening confirmed at both seats, repeated deterministically. Keep fixed opening disabled for untested versions. Existing scripts are not distributed or changed. Contemporary rulings remain approximate for HAT.
- CPU: two opt-in, independently implemented safety-oriented choices in Tactical v2. Pass only with one offered chain activation and an actual legal pass, at sufficient LP against isolated fixed-small-damage spells for costly HAT-legal negates, or when protection has already resolved for a direct attack. Judgment itself is forbidden in HAT and is not included. Other offers and uncertain contexts fall back. No hidden information, no fabricated actions, no default change.
- No relics, custom archetype overrides, banlist removal, or modern summoning mechanics are imported. The upstream CPU already learned some cases; the optional v2 is a regression-guard experiment, not evidence of stronger play.

Verification commands: npm run quality; npm run build; npm run test:release:browser; node tools/rogue-duel/training-test.mjs --real; node --import tsx tools/rogue-duel/benchmark-0268.mjs --games 4; node tools/rogue-duel/arena-telemetry-test.mjs. Use ROGUE_DUEL_ENGINE to select the installed 0.2.68 runtime.

## Native verification (25 December 2026)

- Fixed random cohort: 48 duels (24 paired, 0 failures/caps), both policies 9 wins / 15 losses. New replay rules did not fire in this cohort; no improvement claim. Six targeted legal fixed-opening fixtures independently completed; one actual costly-negate pass observed (seed 65). Shrink guard is unit-tested, not observed in these six. These fixed-opening examples are not strength metrics.
- Arena native verification: 114 decisions through turn 5, 75 chain snapshots, 10 active chains, 10 identified prompt sources, verified branch/rewind.

## Family browser correction

Explicit family selection opens the full HAT pool, including cards already at their legal copy cap (disabled for additional copies). Native hierarchy uses exact setcode membership; editorial groupings with different membership remain clearly labeled as catalog alternatives. Geargia has six native HAT cards, Geargiano has two nested cards, Gear Gigant X is related only through the editorial grouping. Level chips use the installed YGORD level-star asset via the local allowlisted bridge, with a numeric fallback.
