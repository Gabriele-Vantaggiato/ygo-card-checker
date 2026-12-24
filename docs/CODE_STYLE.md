# YGOCC engineering guide

## Architecture

- **core/duel-lab**: pure domain models, HAT validation, sampling, synergy scoring, Rank-Up rules, effect graph, protocol analysis and shared catalog. No feature or DOM dependency in pure modules. The catalog service alone owns data loading and caches it across features.
- **features/adaptive-lab**: composition and comparison; **features/intent-runtime**: declarative intent surfaces; **features/protocollo**: study, interactive arena and Academy. Each feature owns its view and delegates domain logic.
- **tools/rogue-duel**: loopback adapter; core engine loading, batch worker, interactive worker, masked views, bounded sessions and archive indexing are separate responsibilities. Browser sends only decision IDs, not arbitrary core responses.
- **tools/protocollo**: reproducible archive extraction. The full archive is local; derived practice fixtures are generated and excluded from formatting.
- **shared/ui**: reusable presentational components, previews and tokens. Reuse shared components rather than creating duplicate card renderers.

## Formatting and naming

Use the pinned Prettier configuration, including Angular HTML parsing, 2 spaces, single quotes for TypeScript/JavaScript, semicolons, trailing commas, 100-column target and UTF-8 LF. Use descriptive English identifiers; localized UI text in Italian and English. Files are kebab-case; components, classes and interfaces PascalCase; functions and variables camelCase. Avoid abbreviations unless domain-standard (HAT, YDKE, LP). Use Python's PEP 8 for native bridge scripts; SQL migrations follow conventional SQL formatting. Generated datasets, third-party artifacts and native engine scripts are not reformatted.

## Responsibility and boundaries

- Prefer typed operations with explicit errors and pure functions rather than large conditionals or implicit mutation. Use signals for UI state; keep I/O in injectable services. Model inputs/outputs before adding a feature.
- Keep components focused; extract a feature component or domain function when responsibilities diverge. No feature-to-feature imports for shared business logic. Prefer readonly state and exact typed inputs; avoid new unchecked casts. Treat unknown/network data as untrusted.
- Reuse the theme variables, real card thumbnails and existing preview component. Accessible labels, keyboard interaction, mobile layouts and clear busy/error/empty states are mandatory.
- All duels run against legal choices offered by EDOPro; never expose or infer hidden opposing cards. Fixed opening tests are training, not win-rate samples. Heuristic probabilities are labeled as estimates. Suggestions are request-only, with separate apply; no AI necessary.
- Do not silently overwrite an existing deck. Transfer snapshots with YDKE, objective and markers, and save explicit new variants.
- Keep format rules and CPU profiles independent. HAT is the first verified format; current scripts/CPU are experimental, not historical certification.

## Local workflow

```sh
npm ci
npm run format
npm run format:check
npm run quality
npm run build
npm run protocollo:serve -- --archive "path/to/index21.json"
```

Open Protocollo Studio from the site's nav or Adaptive/Intent. The local bridge defaults to 4219 and requires the installed Rogue Duelist engine. The full archive is optional and its path is never committed. Without it, the 768 curated drills and hand analysis work independently. Native Windows capture stays in the Overlay/desktop companion; a web page cannot directly capture MDPro4 without native permission.

The integration regression runs with `npm run test:protocollo:real` on a PC with Rogue Duelist. Test the actual entry point in a local browser, desktop and mobile, and verify no failures/warnings are ignored. Commit behavior changes separately from broad formatting changes when possible.

## Review checklist

1. Reproduce the problem or define the user flow.
2. Keep the existing behavior and saved data intact.
3. Add deterministic tests for both success and failure.
4. Typecheck, format-check, run pure tests, and build production.
5. Verify the affected browser route and document limits. No change to production until the preview is accepted.

## Browser acceptance

The isolated integrated browser test exercises physical drag/drop, context actions, three actual target selections, Time Lab, Academy and Replay navigation. Use `npm run test:browser` with `BROWSER_EXECUTABLE` pointing to an installed supported Chromium browser and `YGOCC_PREVIEW`, `YGOCC_BRIDGE` set to the preview and local engine origins (defaults to the isolated 4220/4221 preview). `YGOCC_TEST_BRIDGE` can route browser test requests to a separately started bridge so a user’s active arena stays untouched. `MOBILE_ONLY=1` runs the 390×844 touch case only. The real combination test independently completes three summons inside EDOPro. Browser tests use a fresh, unauthenticated browser context and block external traffic; they do not modify saved decks.
