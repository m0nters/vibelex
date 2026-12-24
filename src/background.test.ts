import { vi } from "vitest";
import { chromeMock } from "@/test/chromeMock";

describe("background installation handler", () => {
  const normalPopup = "chrome-extension://test/index.html";
  const { getPopup, setPopup, openPopup } = chromeMock.action;
  let onInstalled: (details: chrome.runtime.InstalledDetails) => void;

  beforeAll(async () => {
    await import("./background");
    onInstalled = chromeMock.runtime.onInstalled.addListener.mock.calls[0][0];
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    chromeMock.runtime.getManifest.mockReturnValue({ version: "1.10.0" });
    getPopup.mockResolvedValue(normalPopup);
    setPopup.mockResolvedValue(undefined);
    openPopup.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    chromeMock.runtime.getManifest.mockReset();
    getPopup.mockReset();
    setPopup.mockReset();
    openPopup.mockReset();
  });

  it("opens the thank-you page and configures uninstall feedback on install", () => {
    onInstalled({ reason: "install" });

    expect(getPopup).not.toHaveBeenCalled();
    expect(openPopup).not.toHaveBeenCalled();
    expect(chrome.tabs.create).toHaveBeenCalledWith({
      url: "chrome-extension://test/thank-you.html",
      active: true,
    });
    expect(chrome.runtime.setUninstallURL).toHaveBeenCalledWith(
      "https://forms.gle/EfpEMy8NdidrdVg36",
    );
  });

  it("uses the toolbar for the upgrade and restores the normal popup after opening", async () => {
    let finishOpening!: () => void;
    openPopup.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishOpening = resolve;
      }),
    );
    onInstalled({ reason: "update", previousVersion: "1.9.0" });
    await vi.advanceTimersByTimeAsync(0);

    expect(getPopup).toHaveBeenCalledExactlyOnceWith({});
    expect(setPopup).toHaveBeenCalledExactlyOnceWith({ popup: "updated.html" });
    expect(setPopup).toHaveBeenCalledBefore(openPopup);
    expect(openPopup).toHaveBeenCalledOnce();

    finishOpening();
    await vi.advanceTimersByTimeAsync(0);
    expect(setPopup).toHaveBeenCalledTimes(2);
    expect(setPopup).toHaveBeenLastCalledWith({ popup: normalPopup });
    expect(chrome.tabs.create).not.toHaveBeenCalled();
    expect(chrome.runtime.setUninstallURL).not.toHaveBeenCalled();
    expect(chrome.tabs.onUpdated.addListener).not.toHaveBeenCalled();
  });

  it.each(["1.10.0", "1.10", "1.10.0.1", "2", undefined])(
    "skips reloads and rollbacks from %s to 1.10.0",
    (previousVersion) => {
      onInstalled({ reason: "update", previousVersion });
      expect(getPopup).not.toHaveBeenCalled();
      expect(openPopup).not.toHaveBeenCalled();
      expect(chrome.tabs.onUpdated.addListener).not.toHaveBeenCalled();
    },
  );

  it("ignores browser and shared module updates", () => {
    onInstalled({ reason: "chrome_update" });
    onInstalled({ reason: "shared_module_update" });

    expect(getPopup).not.toHaveBeenCalled();
    expect(openPopup).not.toHaveBeenCalled();
    expect(chrome.tabs.onUpdated.addListener).not.toHaveBeenCalled();
  });

  it("retries a failed restore without opening a second notice", async () => {
    setPopup
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Restore failed"));
    onInstalled({ reason: "update", previousVersion: "1.9.0" });
    await vi.advanceTimersByTimeAsync(0);

    expect(setPopup).toHaveBeenNthCalledWith(2, { popup: normalPopup });
    expect(setPopup).toHaveBeenNthCalledWith(3, { popup: normalPopup });
    expect(openPopup).toHaveBeenCalledOnce();
    expect(chrome.tabs.onUpdated.addListener).not.toHaveBeenCalled();
  });

  it("restores the normal popup before waiting for a single retry", async () => {
    openPopup.mockRejectedValueOnce(new Error("No active window"));
    onInstalled({ reason: "update", previousVersion: "1.9.0" });
    await vi.advanceTimersByTimeAsync(0);

    expect(setPopup).toHaveBeenLastCalledWith({ popup: normalPopup });
    const [onUpdated] = chromeMock.tabs.onUpdated.addListener.mock.calls[0];
    onUpdated(1, { status: "loading" });
    await vi.advanceTimersByTimeAsync(0);
    expect(openPopup).toHaveBeenCalledOnce();

    onUpdated(1, { status: "complete" });
    await vi.advanceTimersByTimeAsync(0);
    expect(chrome.tabs.onUpdated.removeListener).toHaveBeenCalledWith(
      onUpdated,
    );
    expect(openPopup).toHaveBeenCalledTimes(2);
    expect(setPopup).toHaveBeenNthCalledWith(3, { popup: "updated.html" });
    expect(setPopup).toHaveBeenNthCalledWith(4, { popup: normalPopup });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops waiting for a retry if no tab finishes loading", async () => {
    openPopup.mockRejectedValueOnce(new Error("No active window"));
    onInstalled({ reason: "update", previousVersion: "1.9.0" });
    await vi.runAllTimersAsync();

    const [onUpdated] = chromeMock.tabs.onUpdated.addListener.mock.calls[0];
    expect(chrome.tabs.onUpdated.removeListener).toHaveBeenCalledWith(
      onUpdated,
    );
    expect(openPopup).toHaveBeenCalledOnce();
    expect(setPopup).toHaveBeenLastCalledWith({ popup: normalPopup });
  });
});
