# Architecture rules

## Extension entry points

- `src/main.tsx` mounts the React popup application into `index.html`.
- `src/App.tsx` owns the popup `MemoryRouter`, API-key setup state, and top-level Chrome storage operations.
- `src/background.ts` is the Manifest V3 service worker. Keep installation and uninstall behavior there.
- `src/content-script/index.ts` is the content-script bundle entry. It imports `eventListeners.ts` for side effects.
- `public/dictionary-popup.html` hosts the iframe UI used by the content script.
- `public/thank-you.html` hosts the post-install page.
- `public/manifest.json` is the source manifest. Vite produces hashed assets and `build-postprocess.mjs` writes the final paths into `dist/manifest.json`.

## Module boundaries

- Pages compose screens and user interactions.
- Components contain reusable presentation and interaction controls.
- Hooks coordinate reusable React state and side effects.
- Services handle Chrome storage, translation requests, history, statistics, and text-to-speech.
- Utilities handle pure parsing, formatting, color, and layout logic.
- Types and constants are shared data contracts and product limits.
- Locales under `public/locales/` are runtime assets validated by `npm run i18n:check`.

Keep browser-specific effects at the browser boundary. The content script and background service worker cannot use the popup's React or i18n runtime directly. Reuse the existing message types and storage keys when coordinating between contexts.

## Data flow

1. The content script reads selected page text and creates the dictionary button.
2. The dictionary iframe receives the selection and renders the popup screen.
3. `useGeminiTranslation` calls `processTranslation` in the translation service.
4. The translation service reads the API key from Chrome sync storage, calls Gemini, parses the response, and saves successful results to local history.
5. History screens read through `src/services/history/` and never duplicate storage or sorting logic.

API keys are trimmed and stored without provider-specific format validation. API errors are represented by existing `AppException` codes and translated in the UI layer.

## Build artifacts

Treat `dist/` as generated output. Make source changes in `src/`, `public/`, `vite.config.ts`, or `build-postprocess.mjs`, then run the build to regenerate the package. Do not edit hashed asset names or the generated manifest by hand.
