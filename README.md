# YgoCardChecker

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.31.

## Adaptive Deck Lab

HAT 2014 deck experiments, reproducible hand sampling and optional local CPU duels: [setup and limitations](docs/ADAPTIVE-LAB.md).

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Unified Protocollo Studio

Open `/protocollo` from the primary navigation, Adaptive, or Intent. A deck can be loaded by YDKE or as an immutable saved-deck snapshot. Study uses the common HAT catalog and deterministic sampler. Arena uses EDOPro legal commands, contextual card clicks, drag to a legal zone, material choices and optional hints. Time Lab supports one verified alternative branch with up to 200 prior human decisions, compared against exact public state and prompt fingerprints; it keeps the original worker separate until you end the duel. Academy contains 768 curated drills from 25,560 simulated duels and 198,227 positions. Full archive navigation requires the optional local archive input. Replay import remains available at `/protocollo/replay`; older Flow/Combo/Overlay deep links remain as migration fallbacks but are no longer in the primary navigation. No promise of parity for every advanced EDOPro prompt, nor remote browser engine operation without a local bridge.

```sh
npm run protocollo:serve -- --archive "path/to/index21.json"
npm run test:protocollo:real
npm run quality
```

See [engineering guide](docs/CODE_STYLE.md). The optional real-runtime integration tests need installed Rogue Duelist 0.2.67. The bridge never captures MDPro4 or uploads game state; no original game assets or scripts are distributed by YGOCC.

For Lua-derived summon planning, Evolution Lab verification and CPU Replay, see [Summon planning](docs/SUMMON_PLANNING.md).
