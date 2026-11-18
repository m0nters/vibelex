import "@testing-library/jest-dom";
import { vi } from "vitest";
import { createChromeMock } from "./chromeMock";

// jsdom does not implement scrollIntoView — stub it globally so components
// that call element.scrollIntoView() don't throw a TypeError in tests.
Element.prototype.scrollIntoView = vi.fn();

// jsdom does not implement matchMedia, which is used by the dark-mode hook.
if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

// ─── react-i18next global mock ─────────────────────────────────────────────
// Returns the translation key as-is so component tests don't need a real i18n
// backend. Tests assert on keys like "common:enableExtension" rather than actual copy.
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en", changeLanguage: vi.fn() },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: { type: "3rdParty", init: vi.fn() },
}));

// ─── Chrome API global mock ────────────────────────────────────────────────

// This is a browser-boundary fixture, not a production implementation. Tests
// can override individual spies when they need a resolved value or rejection.
vi.stubGlobal("chrome", createChromeMock());
