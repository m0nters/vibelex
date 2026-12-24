import { vi } from "vitest";

type StorageItems = Record<string, unknown>;
type TabUpdatedListener = (
  tabId: number,
  change: chrome.tabs.OnUpdatedInfo,
) => void;

export const createStorageAreaMock = () => ({
  get: vi.fn<
    (
      keys?: string | string[] | StorageItems | null,
      callback?: (items: StorageItems) => void,
    ) => Promise<StorageItems> | void
  >(),
  set: vi.fn<(items: StorageItems) => Promise<void>>(),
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
    getManifest: vi.fn<() => { version: string }>(),
    getURL: vi.fn((path: string) => `chrome-extension://test/${path}`),
    sendMessage: vi.fn(),
    onMessage: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
    onInstalled: {
      addListener: vi.fn<typeof chrome.runtime.onInstalled.addListener>(),
      removeListener: vi.fn(),
    },
    setUninstallURL: vi.fn(),
    OnInstalledReason: {
      INSTALL: "install",
      UPDATE: "update",
    },
  },
  tabs: {
    onUpdated: {
      addListener: vi.fn<(listener: TabUpdatedListener) => void>(),
      removeListener: vi.fn<(listener: TabUpdatedListener) => void>(),
    },
    query:
      vi.fn<
        (query: chrome.tabs.QueryInfo) => Promise<Partial<chrome.tabs.Tab>[]>
      >(),
    sendMessage: vi.fn<(tabId: number, message: unknown) => Promise<unknown>>(),
    create: vi.fn(),
  },
  action: {
    getPopup: vi.fn<(details: chrome.action.TabDetails) => Promise<string>>(),
    setPopup: vi.fn<(details: chrome.action.PopupDetails) => Promise<void>>(),
    openPopup: vi.fn<() => Promise<void>>(),
  },
  scripting: {
    executeScript:
      vi.fn<
        (
          injection: chrome.scripting.ScriptInjection<unknown[], unknown>,
        ) => Promise<chrome.scripting.InjectionResult<unknown>[]>
      >(),
  },
});

// Tests configure this same instance without changing the global Chrome types.
export const chromeMock = createChromeMock();
