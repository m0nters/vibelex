const popupState = vi.hoisted(() => ({
  popup: null as HTMLIFrameElement | null,
  appLanguage: "vi",
  theme: "light" as "dark" | "light",
}));

vi.mock("./state", () => ({
  POPUP_WIDTH: 300,
  getCurrentAppLanguage: vi.fn(async () => popupState.appLanguage),
  getDictionaryPopup: vi.fn(() => popupState.popup),
  getTheme: vi.fn(async () => popupState.theme),
  setDictionaryPopup: vi.fn((popup: HTMLIFrameElement | null) => {
    popupState.popup = popup;
  }),
}));

import {
  closeDictionaryPopup,
  destroyDictionaryPopup,
  showDictionaryPopup,
} from "./dictionaryPopup";

describe("dictionary popup", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    popupState.popup = null;
    popupState.appLanguage = "vi";
    popupState.theme = "light";
    document.body.innerHTML = "";
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 400,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 400,
    });
    Object.defineProperty(window, "scrollX", {
      configurable: true,
      value: 0,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });
    vi.spyOn(window, "getSelection").mockReturnValue({
      rangeCount: 0,
    } as unknown as Selection);
    vi.mocked(chrome.runtime.getURL).mockReturnValue(
      "chrome-extension://test/dictionary-popup.html",
    );
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    destroyDictionaryPopup();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("creates a hidden iframe with the selected theme and stores it", async () => {
    popupState.theme = "dark";

    await showDictionaryPopup("hello", 20, 30);

    const popup = document.getElementById(
      "dictionary-popup",
    ) as HTMLIFrameElement;
    expect(popup).toBeInTheDocument();
    expect(popup.src).toBe("chrome-extension://test/dictionary-popup.html");
    expect(popup.style.width).toBe("300px");
    expect(popup.style.height).toBe("200px");
    expect(popup.style.background).toBe("rgb(15, 23, 42)");
    expect(popup.style.opacity).toBe("0");
    expect(popupState.popup).toBe(popup);
  });

  it("sends translation data after POPUP_READY and reveals the iframe", async () => {
    await showDictionaryPopup("hello", 20, 30);
    const popup = popupState.popup!;
    const postMessage = vi
      .spyOn(popup.contentWindow!, "postMessage")
      .mockImplementation(() => undefined);

    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "POPUP_READY" },
        source: popup.contentWindow,
      }),
    );

    expect(postMessage).toHaveBeenCalledWith(
      {
        type: "TRANSLATE_TEXT",
        text: "hello",
        appLanguage: "vi",
      },
      "*",
    );

    vi.advanceTimersByTime(200);
    expect(popup.style.opacity).toBe("1");
    expect(popup.style.visibility).toBe("visible");
  });

  it("updates height and repositions until the user drags it", async () => {
    await showDictionaryPopup("hello", 20, 30);
    const popup = popupState.popup!;
    vi.spyOn(popup, "getBoundingClientRect").mockReturnValue({
      left: 20,
      top: 30,
    } as DOMRect);
    Object.defineProperty(popup, "offsetLeft", {
      configurable: true,
      value: 20,
    });
    Object.defineProperty(popup, "offsetTop", {
      configurable: true,
      value: 30,
    });

    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "UPDATE_POPUP_HEIGHT", height: 350 },
        source: popup.contentWindow,
      }),
    );
    expect(popup.style.height).toBe("350px");

    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "POPUP_DRAG_START", clientX: 5, clientY: 5 },
        source: popup.contentWindow,
      }),
    );
    expect(popup.style.pointerEvents).toBe("none");

    const move = new MouseEvent("mousemove", { bubbles: true });
    Object.defineProperties(move, {
      pageX: { value: 50 },
      pageY: { value: 70 },
    });
    document.dispatchEvent(move);
    expect(popup.style.left).toBe("45px");
    expect(popup.style.top).toBe("65px");

    document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    expect(popup.style.pointerEvents).toBe("");
  });

  it("ignores messages from another iframe", async () => {
    await showDictionaryPopup("hello", 20, 30);
    const popup = popupState.popup!;
    const otherFrame = document.createElement("iframe");
    document.body.appendChild(otherFrame);

    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "UPDATE_POPUP_HEIGHT", height: 350 },
        source: otherFrame.contentWindow,
      }),
    );

    expect(popup.style.height).toBe("200px");
  });

  it("destroys immediately or closes gracefully with a cleanup message", async () => {
    await showDictionaryPopup("hello", 20, 30);
    const popup = popupState.popup!;
    const postMessage = vi
      .spyOn(popup.contentWindow!, "postMessage")
      .mockImplementation(() => undefined);

    closeDictionaryPopup();
    expect(postMessage).toHaveBeenCalledWith(
      { type: "PARENT_CLOSING_POPUP" },
      "*",
    );
    expect(popupState.popup).toBe(popup);

    vi.advanceTimersByTime(50);
    expect(popupState.popup).toBeNull();
    expect(document.getElementById("dictionary-popup")).not.toBeInTheDocument();

    await showDictionaryPopup("again", 20, 30);
    destroyDictionaryPopup();
    expect(popupState.popup).toBeNull();
  });
});
