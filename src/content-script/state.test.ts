import {
  getCurrentAppLanguage,
  getDictionaryButton,
  getDictionaryButtonText,
  getDictionaryPopup,
  getExtensionEnabled,
  getLastSelectedText,
  getTheme,
  isExtensionEnabled,
  setDictionaryButton,
  setDictionaryPopup,
  setExtensionEnabled,
  setLastSelectedText,
} from "./state";

describe("content-script state", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setDictionaryButton(null);
    setDictionaryPopup(null);
    setExtensionEnabled(true);
    setLastSelectedText(null);
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: false }),
    });
  });

  it("stores and retrieves mutable DOM state", () => {
    const button = document.createElement("div");
    const popup = document.createElement("iframe");

    setDictionaryButton(button);
    setDictionaryPopup(popup);
    setExtensionEnabled(false);
    setLastSelectedText("hello");

    expect(getDictionaryButton()).toBe(button);
    expect(getDictionaryPopup()).toBe(popup);
    expect(getExtensionEnabled()).toBe(false);
    expect(getLastSelectedText()).toBe("hello");
  });

  it("reads the saved app language and defaults to English", async () => {
    vi.mocked(chrome.storage.sync.get).mockResolvedValueOnce({
      appLangCode: "vi",
    });
    await expect(getCurrentAppLanguage()).resolves.toBe("vi");

    vi.mocked(chrome.storage.sync.get).mockResolvedValueOnce({});
    await expect(getCurrentAppLanguage()).resolves.toBe("en");
  });

  it("falls back to English when language storage fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(chrome.storage.sync.get).mockRejectedValueOnce(
      new Error("storage unavailable"),
    );

    await expect(getCurrentAppLanguage()).resolves.toBe("en");
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("returns the localized dictionary label and handles unknown languages", async () => {
    vi.mocked(chrome.storage.sync.get)
      .mockResolvedValueOnce({ appLangCode: "vi" })
      .mockResolvedValueOnce({ appLangCode: "pt" });

    await expect(getDictionaryButtonText()).resolves.toBe("tra từ điển");
    await expect(getDictionaryButtonText()).resolves.toBe("dictionary");
  });

  it("prefers a saved theme and otherwise uses the system preference", async () => {
    vi.mocked(chrome.storage.local.get).mockResolvedValueOnce({
      theme: "dark",
    });
    await expect(getTheme()).resolves.toBe("dark");

    vi.mocked(chrome.storage.local.get).mockResolvedValueOnce({});
    vi.mocked(window.matchMedia).mockReturnValueOnce({
      matches: true,
    } as MediaQueryList);
    await expect(getTheme()).resolves.toBe("dark");

    vi.mocked(chrome.storage.local.get).mockResolvedValueOnce({});
    vi.mocked(window.matchMedia).mockReturnValueOnce({
      matches: false,
    } as MediaQueryList);
    await expect(getTheme()).resolves.toBe("light");
  });

  it("uses the system preference when theme storage fails", async () => {
    vi.mocked(chrome.storage.local.get).mockRejectedValueOnce(
      new Error("storage unavailable"),
    );
    vi.mocked(window.matchMedia).mockReturnValueOnce({
      matches: true,
    } as MediaQueryList);

    await expect(getTheme()).resolves.toBe("dark");
  });

  it("treats only an explicit false value as disabled", async () => {
    vi.mocked(chrome.storage.sync.get)
      .mockResolvedValueOnce({ extensionEnabled: false })
      .mockResolvedValueOnce({ extensionEnabled: true })
      .mockResolvedValueOnce({});

    await expect(isExtensionEnabled()).resolves.toBe(false);
    await expect(isExtensionEnabled()).resolves.toBe(true);
    await expect(isExtensionEnabled()).resolves.toBe(true);
  });

  it("defaults to enabled when extension state storage fails", async () => {
    vi.mocked(chrome.storage.sync.get).mockRejectedValueOnce(
      new Error("storage unavailable"),
    );

    await expect(isExtensionEnabled()).resolves.toBe(true);
  });
});
