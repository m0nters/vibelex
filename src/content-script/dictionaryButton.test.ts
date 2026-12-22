import { chromeMock } from "@/test/chromeMock";
import {
  getButtonPosition,
  showDictionaryButton,
  updateDictionaryButton,
  closeDictionaryButton,
} from "./dictionaryButton";
import { getDictionaryButton, setDictionaryButton } from "./state";
import { showDictionaryPopup } from "./dictionaryPopup";

vi.mock("./dictionaryPopup", () => ({
  showDictionaryPopup: vi.fn(),
}));

describe("dictionary button", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    closeDictionaryButton();
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 300,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 200,
    });
    Object.defineProperty(window, "scrollX", {
      configurable: true,
      value: 0,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });
  });

  afterEach(() => {
    closeDictionaryButton();
    document.body.innerHTML = "";
  });

  function mockSelection(rects: DOMRect[]) {
    const text = document.createTextNode("selected text");
    document.body.appendChild(text);
    const range = document.createRange();
    range.selectNodeContents(text);
    Object.defineProperty(range, "getClientRects", {
      configurable: true,
      value: vi.fn().mockReturnValue(rects),
    });
    vi.spyOn(window, "getSelection").mockReturnValue({
      rangeCount: 1,
      getRangeAt: () => range,
    } as unknown as Selection);
  }

  it("positions a selected-text button below the final line and clamps it", () => {
    mockSelection([
      {
        right: 290,
        bottom: 80,
        top: 60,
        width: 100,
        height: 20,
      } as DOMRect,
    ]);

    expect(getButtonPosition(0, 0)).toEqual({ xPos: 212, yPos: 85 });
  });

  it("flips above when there is not enough space below", () => {
    mockSelection([
      {
        right: 100,
        bottom: 190,
        top: 170,
        width: 50,
        height: 20,
      } as DOMRect,
    ]);

    expect(getButtonPosition(0, 0)).toEqual({ xPos: 80, yPos: 139 });
  });

  it("uses and clamps the mouse fallback for native form selections", () => {
    mockSelection([]);

    expect(getButtonPosition(290, 40)).toEqual({ xPos: 212, yPos: 50 });
  });

  it("creates, updates, and removes the button with its interactions", async () => {
    chromeMock.storage.sync.get.mockResolvedValue({ appLangCode: "en" });
    chromeMock.storage.local.get.mockResolvedValue({ theme: "light" });

    await showDictionaryButton("hello", 10, 20);
    const button = getDictionaryButton();
    expect(button).toBeInstanceOf(HTMLElement);
    expect(button).toHaveAttribute("id", "dictionary-button");
    expect(button).toHaveTextContent("dictionary");
    button?.dispatchEvent(new MouseEvent("mouseenter"));
    expect(button?.style.background).toBe("rgb(79, 70, 229)");
    button?.dispatchEvent(new MouseEvent("mouseleave"));
    expect(button?.style.background).toBe("white");

    await updateDictionaryButton();
    expect(button?.textContent).toBe("dictionary");

    button?.click();
    await Promise.resolve();
    expect(showDictionaryPopup).toHaveBeenCalledWith("hello", 10, 20);
    expect(getDictionaryButton()).toBeNull();

    // The context-menu handler is safe even after the button is recreated.
    await showDictionaryButton("hello", 10, 20);
    getDictionaryButton()?.dispatchEvent(new MouseEvent("contextmenu"));
    expect(getDictionaryButton()).toBeNull();
  });

  it("updates an existing button using dark theme colors", async () => {
    const button = document.createElement("div");
    setDictionaryButton(button);
    document.body.appendChild(button);
    chromeMock.storage.sync.get.mockResolvedValue({ appLangCode: "vi" });
    chromeMock.storage.local.get.mockResolvedValue({ theme: "dark" });

    await updateDictionaryButton();

    expect(button.textContent).toBe("tra từ điển");
    expect(button.style.background).toBe("rgb(30, 41, 59)");
    expect(button.style.color).toBe("rgb(129, 140, 248)");
  });
});
