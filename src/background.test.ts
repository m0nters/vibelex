describe("background installation handler", () => {
  let onInstalled: (details: {
    reason: string;
    previousVersion?: string;
  }) => void;
  let installReason: string;
  let updateReason: string;

  beforeAll(async () => {
    vi.clearAllMocks();
    installReason = chrome.runtime.OnInstalledReason.INSTALL;
    updateReason = chrome.runtime.OnInstalledReason.UPDATE;
    await import("./background");
    onInstalled = vi.mocked(chrome.runtime.onInstalled.addListener).mock
      .calls[0][0] as typeof onInstalled;
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens the thank-you page and configures uninstall feedback on install", () => {
    onInstalled({ reason: installReason });

    expect(chrome.tabs.create).toHaveBeenCalledWith({
      url: "chrome-extension://test/thank-you.html",
      active: true,
    });
    expect(chrome.runtime.setUninstallURL).toHaveBeenCalledWith(
      "https://forms.gle/EfpEMy8NdidrdVg36",
    );
  });

  it("does not open a tab or reset uninstall feedback on update", () => {
    onInstalled({ reason: updateReason, previousVersion: "1.2.3" });

    expect(chrome.tabs.create).not.toHaveBeenCalled();
    expect(chrome.runtime.setUninstallURL).not.toHaveBeenCalled();
  });
});
