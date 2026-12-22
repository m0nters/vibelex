# Testing Rules

## Stack

- Vitest runs in jsdom with the configuration in `vite.config.ts`.
- Component tests use `@testing-library/react`. The shared setup in `src/test/setup.ts` loads `@testing-library/jest-dom/vitest` and installs the Chrome fixture.

## TypeScript and validation

The root `tsconfig.json` references `tsconfig.app.json`, `tsconfig.node.json`, and `tsconfig.test.json`. VS Code uses the test project for `src/**/*.test.ts`, `src/**/*.test.tsx`, and `src/test/`. It inherits strict checking, JSX, and the `@/` alias from the app project. Its `"exclude": []` clears the inherited test exclusions. Keep Vitest globals in the test project.

- Run a focused file while iterating, for example `npm run test:run -- src/content-script/state.test.ts`.
- Run `npm run typecheck:test` to check test types and `npm run test:verbose` to execute the full suite. Use `npx tsc -b` to type-check all three projects together.
- `npm run build` runs Vitest, then delegates to `npm run build:fast`. The build's TypeScript step checks only the app and Node projects. Run the test type-check separately when changing tests or fixtures.

---

## General Rules

### Use Vitest globals consistently
`describe`, `it`, `expect`, `vi`, `beforeEach`, `afterEach`, `beforeAll`, and `afterAll` are globally available via `globals: true` in `vite.config.ts`.

Prefer the globals for test structure and assertions. Import `vi` when a file uses explicit mock APIs and preserve the existing import style when editing a test file.

✅ Correct:
```ts
describe("myFunc", () => {
  it("does something", () => {
    expect(myFunc()).toBe(true);
  });
});
```

❌ Wrong — unnecessary import:
```ts
import { describe, it, expect } from "vitest"; // ← remove this
```

### Create a test file for every new piece of logic
Whenever you create a new:
- **Utility function** → add `src/utils/myUtil.test.ts`
- **Service function** → add `src/services/*/myService.test.ts`
- **Custom hook** → add `src/hooks/useMyHook.test.ts`
- **UI component** → add `src/components/*/MyComponent.test.tsx` (Phase 4)

Test files live alongside the source file they test.

### All imports must be at the top of the file
`import` declarations are statically hoisted in ESM. Never place them mid-file after test code — it is structurally wrong and confusing even if it happens to work at runtime.

---

## Mocking Rules

### Chrome API mocking
`src/test/setup.ts` calls `vi.stubGlobal("chrome", chromeMock)`. Application code uses global `chrome`. In tests, import the same instance from `@/test/chromeMock` and configure its spies directly. Assertions can use either reference.

Do not cast Chrome methods to `any` or wrap them in `vi.mocked()` to set responses. The global Chrome types describe the browser API. For overloaded methods, TypeScript can infer the callback signature returning `void` even when the code awaits a Promise. The fixture exposes the Vitest methods directly.

```ts
import { vi } from "vitest";
import { chromeMock } from "@/test/chromeMock";
import { getCurrentAppLanguage } from "@/content-script/state";

beforeEach(() => {
  vi.clearAllMocks();
});

it("reads the saved app language", async () => {
  chromeMock.storage.sync.get.mockResolvedValueOnce({ appLangCode: "vi" });

  await expect(getCurrentAppLanguage()).resolves.toBe("vi");
  expect(chromeMock.storage.sync.get).toHaveBeenCalledWith(["appLangCode"]);
});
```

Use `mockRejectedValueOnce(new Error("storage unavailable"))` to simulate a failed read. For code that uses both `get(keys)` and `get(keys, callback)`, support both forms in one implementation. The fixture infers the parameter types.

```ts
chromeMock.storage.sync.get.mockImplementation((_keys, callback) => {
  const data = { sourceLangCode: "en" };
  if (callback) return callback(data);
  return Promise.resolve(data);
});
```

- Prefer one-shot responses for individual calls. `vi.clearAllMocks()` clears call history but leaves implementations and queued responses in place. Use `.mockReset()` on the affected spy in `afterEach` to clear persistent implementations or unused responses. Set any shared defaults in `beforeEach`.
- Set mutable fixture values such as `chromeMock.runtime.id = "test-extension"` and restore `chromeMock.runtime.id = undefined` in `afterEach`. The browser's `chrome.runtime.id` is read-only.
- If an API is missing, extend the fixture in `src/test/chromeMock.ts` with a typed `vi.fn` for the calls under test. Reuse the installed instance. Do not install `vitest-chrome` or replace the global in individual tests.

### Module mocking with `vi.mock`
Use `vi.mock` with `importOriginal` to avoid accidentally mocking the entire module:

```ts
vi.mock("./historyStorage", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./historyStorage")>();
  return {
    ...actual,           // keep all real exports
    getHistory: vi.fn(), // only override what you need
  };
});
```

### Browser globals and storage

Tests run in jsdom under the Node 22 baseline recorded in `.nvmrc`. Do not depend on experimental browser globals provided by a particular Node release. If a test uses `localStorage`, `sessionStorage`, or another browser API, provide a deterministic mock in `src/test/setup.ts` when jsdom does not guarantee it.

### Fake timers — always clean up in `afterEach`
Never call `vi.useRealTimers()` only at the end of a test body. If an assertion throws, the cleanup never runs and timers will bleed into subsequent tests.

```ts
// ✅ Correct
afterEach(() => {
  vi.useRealTimers();
});

it("uses a fixed timestamp", () => {
  vi.useFakeTimers();
  vi.setSystemTime(9999);
  // ... assertions
});

// ❌ Wrong — leaks if assertion fails
it("bad pattern", () => {
  vi.useFakeTimers();
  vi.setSystemTime(9999);
  expect(...).toBe(...); // if this throws, useRealTimers never runs
  vi.useRealTimers();
});
```

---

## Assertion Rules

### Use `toBeCloseTo` for floating-point values
Never use exact equality for calculated percentages, ratios, or `Date`-based values:

```ts
// ✅ Robust
expect(result.percentage).toBeCloseTo(66.67, 1);

// ❌ Fragile — relies on identical IEEE-754 bit pattern
expect(result.percentage).toBe((2 / 3) * 100);
```

### Use specific queries, not weak length guards
A test weakened to `toBeGreaterThan(0)` is almost no test at all. If a fuzzy search or filter returns unexpected extra results, fix the test data or query to be more specific rather than loosening the assertion.

```ts
// ✅ Use a specific enough term so the result is exactly 1
const result = await searchHistory("con mèo"); // full phrase
expect(result).toHaveLength(1);

// ❌ Weak — doesn't verify uniqueness
const result = await searchHistory("mèo");
expect(result.length).toBeGreaterThan(0);
```

### Avoid mutating shared test fixtures
Always spread or clone arrays before passing them to functions that might sort in place:

```ts
const shared = [entryA, entryB];

// ✅ Safe copy
vi.mocked(getHistory).mockResolvedValue([...shared]);
```

---

## Test Tiers

| Tier | Scope | Location | Mocks needed |
|------|-------|----------|--------------|
| 1 — Pure unit | Utility functions with no I/O | `src/utils/*.test.ts` | None |
| 2 — Service | Functions calling Chrome APIs | `src/services/**/*.test.ts` | `chromeMock` and `vi.mock` for storage modules |
| 3 — Hooks | Custom React hooks | `src/hooks/*.test.ts` | Services and `chromeMock` |
| 4 — Components | UI rendering & interaction | `src/components/**/*.test.tsx` | Services + hooks via `vi.mock` |

Start at the lowest tier that exercises the logic you want to verify.
