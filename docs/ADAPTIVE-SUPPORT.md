# Adaptive support ranking: deterministic evidence, not a legality oracle

Generated `src/app/core/duel-lab/support-index.generated.ts` from the local HAT catalog, the existing card search index and registered/manual Lua callback snapshots. Regenerate with:

```sh
node --import tsx tools/adaptive-lab/build-support-index.mjs
node --import tsx --test tools/adaptive-lab/support-recommender.test.mjs
```

The generated index contains compact predicates, not card text, Lua scripts, game assets or mod source. Evidence is intentionally conservative and incomplete; the offline text and Lua snapshots are current local metadata, not proof of historical rulings or activation legality.

## Ranking evidence

- Rank-Up routes remain strongest and explicit; no effect parser can replace the existing material checks.
- Positive exact named and genuine archetype/setcode support is strong. The dominant family is based on multiple distinct resources and the chosen focus, not a one-off card, broad tag, or narrative archetype label. A name of a card or family in a negative clause is an exclusion, not a synergy.
- Specific inventory predicates for own Deck/Extra Deck, hand, field or Graveyard are evaluated against the current deck composition; race, attribute, level, Normal/Fusion/Xyz etc. matter. Xyz ranks are not levels. A missing target, cost, family or named requirement marks a dependency absent. If the card has other independent evidence, keep it as conditional; unsupported co-presence alone is insufficient to recommend it. This does not blacklist a legal card in the whole pool.
- Lua operation evidence plus text direction distinguishes discard-by-effect (including Fiend-only filters) from discard cost, opponent-only discard, and sending without discarding. Repeated self-side discard actions are favored over coin tosses, opponent triggers or otherwise-conditional actions. Grave setup requires a card actually able to benefit from the Deck-to-grave path (not field-only triggers), matching source restrictions and current required targets. A single source and cards that cannot be Normal Summoned are weak.
- Historical co-presence supports, but cannot dominate, explicit/resource evidence. Rogue preference still penalizes ubiquitous staples when they have no concrete interaction. Exotic cross-archetype links remain candidates if their resources are available.

## Limits

Catalogue predicates are necessary-resource filters, not a simulation of board timing, chain order, target validity, card locks, alternate branches, hidden zones or costs paid in the current state. Multi-effect cards and scripts can contain alternatives not captured by the conservative index. Labels such as conditional, dependency-missing, resource-fit or grave-setup refer to this study context, not a guarantee of summoning or winning. All paths still need real EDOPro validation.

Regression cases include C5/Astral, Bujin, Dark World, positive Lightsworn search, opponent-only discards, rank-versus-level and negative Number exclusion. Decks are preserved and copy limits/placement remain unchanged.
