# VibeLex agent instructions

These instructions apply to the whole repository. Read them before making a change. More specific guidance lives in `.agents/rules/`.

## Start here

- Read [the architecture rules](.agents/rules/architecture.md) before changing application structure or extension boundaries.
- Read [the dependency rules](.agents/rules/dependencies.md) before changing `package.json`, `package-lock.json`, build tooling, or test tooling.
- Read [the privacy rules](.agents/rules/privacy.md) before changing data handling, permissions, network requests, storage, history, or external services.
- Read [the testing rules](.agents/rules/testing.md) for test setup, Chrome API mocks, and test placement.
- Read [the UI rules](.agents/rules/ui.md) for Tailwind and dark-mode changes.

## Runtime and dependency baseline

- Use Node 22. The repository records this in `.nvmrc` and `package.json`.
- Run `npm ci` from the lockfile before testing a fresh checkout.
- Treat `package-lock.json` as the exact dependency baseline. Update it through npm commands when dependencies change.
- Check `node --version` and `npm ls --depth=0` when a result differs between machines.

## Required validation

- Run `npm run build` for a production-facing change. It runs the i18n check and full Vitest suite, then `npm run build:fast` type-checks the app and Node projects, runs lint, builds with Vite, and post-processes the manifest.
- Run `npm run typecheck:test` when adding or changing tests, fixtures, or test setup. The production build skips test type-checking. Use `npx tsc -b` to check all three TypeScript projects together.
- Run the smallest relevant test file while iterating, then run `npm run test:verbose` before finishing.
- Run `npm run lint` for source changes that affect TypeScript, React, or Tailwind classes.
- Report any validation that could not run and the reason.

## Architecture at a glance

- This is a Manifest V3 Chrome extension built with Vite and React.
- `src/main.tsx` starts the popup application and `src/App.tsx` owns the popup router and top-level API-key state.
- Popup screens live under `src/pages/`. Shared React controls live under `src/components/`. Reusable behavior lives under `src/hooks/`, `src/services/`, `src/utils/`, and `src/config/`.
- `src/background.ts` is the service-worker entry point.
- `src/content-script/index.ts` is the content-script entry point. It imports `eventListeners.ts` for side-effect registration and coordinates selected text, the dictionary button, and the dictionary iframe.
- `src/services/translationService.ts` calls Google Gemini, parses the response, and saves successful translations through the history service.
- `src/services/history/` owns history storage, sorting, searching, display text, and statistics.
- The root `tsconfig.json` references the app, Node, and test projects. Keep test files and `src/test/` in `tsconfig.test.json` so VS Code can resolve Vitest globals while the app project stays independent.
- `src/test/setup.ts` installs jsdom helpers, Vitest DOM matchers, the i18n mock, and the shared `chromeMock` as global `chrome`.
- `vite.config.ts` defines the popup, dictionary popup, thank-you page, content-script, and background entry points. `build-postprocess.mjs` copies generated files and updates hashed manifest paths.
- `public/manifest.json`, `public/locales/`, and the HTML files under `public/` are source assets. `dist/` is generated output and must not be edited by hand.

## Coding rules

- Preserve existing public behavior unless the task changes it explicitly. Reuse existing services, types, hooks, and components before adding new abstractions.
- Keep browser boundaries explicit. Use the existing Chrome API helpers and mocks instead of introducing another browser API wrapper or test mock library.
- In tests, import `{ chromeMock } from "@/test/chromeMock"` to configure Chrome spies and mutable fixture values. Keep application code on global `chrome`. Do not cast Chrome APIs to `any`. See the [Chrome mock examples](.agents/rules/testing.md#chrome-api-mocking).
- API keys are trimmed and stored without format validation. Do not add a provider-specific key shape check unless the product requirement changes.
- Keep user-facing translation of service errors in the component layer. Services and hooks should use the existing `AppException` error codes rather than importing i18n.
- Keep asynchronous Chrome storage and tab operations error-tolerant in the same style as the surrounding code.
- Add or update a focused test alongside new behavior. Keep tests deterministic and clean up fake timers, listeners, and other global state.
- Avoid unrelated formatting churn, generated files, dependency upgrades, and documentation changes.

## Privacy policy requirement

Update `privacy-policy.html` in the same change when the extension's data practices change significantly. Review it when a change affects any of the following:

- Data sent to Google Gemini or any other external service
- API keys, authentication, account data, or other secrets
- Chrome sync storage, local storage, translation history, retention, deletion, export, or backup behavior
- `permissions` or `host_permissions` in `public/manifest.json`
- Analytics, telemetry, logging, advertising, crash reporting, or uninstall feedback
- New user information collected or a new purpose for existing information

Update the policy's effective date and describe the new behavior accurately. Internal refactors, test-only changes, styling changes, and dependency patches do not require a policy edit unless they change data handling. Review the policy claims against the implementation before finishing a qualifying change.

## Shared guidance files

`AGENTS.md` is the repository's canonical entry point for coding agents. `CLAUDE.md` points to this file so Claude-compatible tools use the same guidance. Detailed rules remain in `.agents/rules/` and are intentionally shared by all agents.

No external joint rules repository is configured for this project. Do not invent a remote URL. If the team adopts one, add its verified URL and synchronization instructions here while keeping repository-specific architecture and privacy rules in this repository.
