const listeners = vi.hoisted(() => ({
  button: null as HTMLElement | null,
  popup: null as HTMLIFrameElement | null,
  extensionEnabled: true,
  lastSelectedText: null as string | null,
  isExtensionEnabled: vi.fn(async () => true),
  setExtensionEnabled: vi.fn((enabled: boolean) => {
    listeners.extensionEnabled = enabled;
  }),
  getDictionaryButton: vi.fn(() => listeners.button),
  getDictionaryPopup: vi.fn(() => listeners.popup),
  getLastSelectedText: vi.fn(() => listeners.lastSelectedText),
  setLastSelectedText: vi.fn((text: string | null) => {
    listeners.lastSelectedText = text;
  }),
  getButtonPosition: vi.fn(() => ({ xPos: 10, yPos: 20 })),
  showDictionaryButton: vi.fn(async () => undefined),
  updateDictionaryButton: vi.fn(async () => undefined),
  closeDictionaryButton: vi.fn(),
  closeDictionaryPopup: vi.fn(),
  destroyDictionaryPopup: vi.fn(),
}));

vi.mock("./dictionaryButton", () => ({
  closeDictionaryButton: listeners.closeDictionaryButton,
  getButtonPosition: listeners.getButtonPosition,
  showDictionaryButton: listeners.showDictionaryButton,
  updateDictionaryButton: listeners.updateDictionaryButton,
}));

vi.mock("./dictionaryPopup", () => ({
  closeDictionaryPopup: listeners.closeDictionaryPopup,
  destroyDictionaryPopup: listeners.destroyDictionaryPopup,
}));

vi.mock("./state", () => ({
  getDictionaryButton: listeners.getDictionaryButton,
  getDictionaryPopup: listeners.getDictionaryPopup,
  getLastSelectedText: listeners.getLastSelectedText,
  isExtensionEnabled: listeners.isExtensionEnabled,
  setExtensionEnabled: listeners.setExtensionEnabled,
  setLastSelectedText: listeners.setLastSelectedText,
}));

describe("content-script event listeners", () => {
  let messageHandler: (
    message: { type: string; enabled?: boolean },
    sender: unknown,
    sendResponse: (response: unknown) => void,
  ) => Promise<void>;
  let registeredAtModuleLoad = false;
  let initializedAtModuleLoad = false;

  beforeAll(async () => {
    vi.clearAllMocks();
    await import("./eventListeners");
    await Promise.resolve();
    registeredAtModuleLoad =
      vi.mocked(chrome.runtime.onMessage.addListener).mock.calls.length === 1;
    initializedAtModuleLoad =
      listeners.isExtensionEnabled.mock.calls.length > 0;
    messageHandler = vi.mocked(chrome.runtime.onMessage.addListener).mock
      .calls[0][0] as typeof messageHandler;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    listeners.button = null;
    listeners.popup = null;
    listeners.extensionEnabled = true;
    listeners.lastSelectedText = null;
    listeners.isExtensionEnabled.mockResolvedValue(true);
    vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "",
    } as unknown as Selection);
  });

  it("registers the runtime message listener and initializes enabled state", async () => {
    await Promise.resolve();

    expect(registeredAtModuleLoad).toBe(true);
    expect(initializedAtModuleLoad).toBe(true);
  });

  it("disables the extension and removes visible controls", async () => {
    const button = document.createElement("div");
    const popup = document.createElement("iframe");
    document.body.appendChild(popup);
    listeners.button = button;
    listeners.popup = popup;
    const sendResponse = vi.fn();

    await messageHandler(
      { type: "EXTENSION_TOGGLE", enabled: false },
      {},
      sendResponse,
    );

    expect(listeners.setExtensionEnabled).toHaveBeenCalledWith(false);
    expect(listeners.closeDictionaryButton).toHaveBeenCalledOnce();
    expect(listeners.closeDictionaryPopup).toHaveBeenCalledOnce();
    expect(sendResponse).toHaveBeenCalledWith({ success: true });
  });

  it("updates the button and forwards language changes to the popup", async () => {
    const button = document.createElement("div");
    const popup = document.createElement("iframe");
    document.body.appendChild(popup);
    const postMessage = vi
      .spyOn(popup.contentWindow!, "postMessage")
      .mockImplementation(() => undefined);
    listeners.button = button;
    listeners.popup = popup;
    const sendResponse = vi.fn();

    await messageHandler({ type: "LANGUAGE_CHANGED" }, {}, sendResponse);

    expect(listeners.updateDictionaryButton).toHaveBeenCalledOnce();
    expect(postMessage).toHaveBeenCalledWith({ type: "LANGUAGE_CHANGED" }, "*");
    expect(sendResponse).toHaveBeenCalledWith({ success: true });
  });

  it("shows a button for normalized selected text and ignores disabled state", async () => {
    listeners.isExtensionEnabled.mockResolvedValue(true);
    vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "  hello   world  ",
    } as unknown as Selection);

    document.dispatchEvent(
      new MouseEvent("mouseup", { clientX: 30, clientY: 40 }),
    );
    await Promise.resolve();

    expect(listeners.setLastSelectedText).toHaveBeenCalledWith("hello world");
    expect(listeners.getButtonPosition).toHaveBeenCalledWith(30, 40);
    expect(listeners.showDictionaryButton).toHaveBeenCalledWith(
      "hello world",
      10,
      20,
    );

    vi.clearAllMocks();
    listeners.isExtensionEnabled.mockResolvedValue(false);
    document.dispatchEvent(
      new MouseEvent("mouseup", { clientX: 1, clientY: 2 }),
    );
    await Promise.resolve();
    expect(listeners.showDictionaryButton).not.toHaveBeenCalled();
  });

  it("closes controls when selection is cleared or the page is clicked outside", async () => {
    listeners.isExtensionEnabled.mockResolvedValue(true);
    vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "",
    } as unknown as Selection);
    document.dispatchEvent(new MouseEvent("mouseup"));
    await Promise.resolve();
    expect(listeners.setLastSelectedText).toHaveBeenCalledWith(null);
    expect(listeners.closeDictionaryButton).toHaveBeenCalled();

    vi.clearAllMocks();
    const button = document.createElement("div");
    const popup = document.createElement("iframe");
    listeners.button = button;
    listeners.popup = popup;
    document.body.append(button, popup);
    document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));

    expect(listeners.closeDictionaryButton).toHaveBeenCalledOnce();
    expect(listeners.closeDictionaryPopup).toHaveBeenCalledOnce();
  });

  it("destroys the popup when the popup asks to close", () => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "POPUP_CLOSE_BUTTON_CLICKED" },
      }),
    );
    window.dispatchEvent(
      new MessageEvent("message", { data: { type: "POPUP_BLURRED" } }),
    );

    expect(listeners.destroyDictionaryPopup).toHaveBeenCalledTimes(2);
  });

  it("closes the popup after the page loses focus", () => {
    vi.useFakeTimers();
    vi.spyOn(document, "hasFocus").mockReturnValue(false);

    window.dispatchEvent(new Event("blur"));
    vi.advanceTimersByTime(10);

    expect(listeners.closeDictionaryButton).toHaveBeenCalled();
    expect(listeners.closeDictionaryPopup).toHaveBeenCalled();
    vi.useRealTimers();
  });
});
