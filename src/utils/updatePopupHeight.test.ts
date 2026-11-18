import { updatePopupHeight } from "./updatePopupHeight";

describe("updatePopupHeight", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  function renderLayout(height: number) {
    document.body.innerHTML = `
      <div id="root">
        <div class="min-h-screen max-h-screen">
          <div id="dictionary-content-wrapper" class="flex-1"></div>
        </div>
      </div>
    `;
    const container = document.querySelector("#root > div") as HTMLElement;
    vi.spyOn(container, "getBoundingClientRect").mockReturnValue({
      top: 0,
      bottom: height,
      height,
    } as DOMRect);
    return {
      container,
      contentWrapper: document.getElementById(
        "dictionary-content-wrapper",
      ) as HTMLElement,
    };
  }

  it("does nothing when the popup layout is not mounted", () => {
    const postMessageSpy = vi.spyOn(window.parent, "postMessage");

    updatePopupHeight();
    vi.advanceTimersByTime(100);

    expect(postMessageSpy).not.toHaveBeenCalled();
    postMessageSpy.mockRestore();
  });

  it("posts a height with the minimum clamp and restores layout classes", () => {
    const { container, contentWrapper } = renderLayout(100);
    const postMessageSpy = vi
      .spyOn(window.parent, "postMessage")
      .mockImplementation(() => undefined);

    updatePopupHeight();
    vi.advanceTimersByTime(100);

    expect(container.classList).toContain("min-h-screen");
    expect(container.classList).toContain("max-h-screen");
    expect(contentWrapper.classList).toContain("flex-1");
    expect(contentWrapper.classList).not.toContain("overflow-y-auto");
    expect(postMessageSpy).toHaveBeenCalledWith(
      { type: "UPDATE_POPUP_HEIGHT", height: 150 },
      "*",
    );
    postMessageSpy.mockRestore();
  });

  it("caps tall content and enables scrolling", () => {
    const { contentWrapper } = renderLayout(650);
    const postMessageSpy = vi
      .spyOn(window.parent, "postMessage")
      .mockImplementation(() => undefined);

    updatePopupHeight();
    vi.advanceTimersByTime(100);

    expect(contentWrapper.classList).toContain("overflow-y-auto");
    expect(postMessageSpy).toHaveBeenCalledWith(
      { type: "UPDATE_POPUP_HEIGHT", height: 500 },
      "*",
    );
    postMessageSpy.mockRestore();
  });

  it("includes a visible absolute child that extends beyond the container", () => {
    const { container } = renderLayout(200);
    const absoluteChild = document.createElement("div");
    absoluteChild.className = "absolute";
    vi.spyOn(absoluteChild, "getBoundingClientRect").mockReturnValue({
      bottom: 300,
    } as DOMRect);
    container.appendChild(absoluteChild);

    const postMessageSpy = vi
      .spyOn(window.parent, "postMessage")
      .mockImplementation(() => undefined);
    updatePopupHeight();
    vi.advanceTimersByTime(100);

    expect(postMessageSpy).toHaveBeenCalledWith(
      { type: "UPDATE_POPUP_HEIGHT", height: 320 },
      "*",
    );
    postMessageSpy.mockRestore();
  });
});
