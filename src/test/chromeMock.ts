import { vi } from "vitest";

export const createStorageAreaMock = () => ({
  get: vi.fn(),
  set: vi.fn(),
  remove: vi.fn(),
  clear: vi.fn(),
});

/**
 * A browser-boundary fixture shared by unit and content-script tests.
 * Every method is a spy so a test can provide the exact Chrome response it
 * needs without contacting a browser or extension runtime.
 */
export const createChromeMock = () => ({
  storage: {
    local: createStorageAreaMock(),
    sync: createStorageAreaMock(),
    session: createStorageAreaMock(),
    managed: createStorageAreaMock(),
    onChanged: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
  },
  runtime: {
    id: undefined as string | undefined,
    getURL: vi.fn((path: string) => `chrome-extension://test/${path}`),
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onInstalled: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    setUninstallURL: vi.fn(),
    OnInstalledReason: {
      INSTALL: "install",
      UPDATE: "update",
    },
  },
  tabs: {
    query: vi.fn(),
    sendMessage: vi.fn(),
    create: vi.fn(),
  },
  scripting: {
    executeScript: vi.fn(),
  },
});
