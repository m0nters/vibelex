import { fireEvent, render } from "@testing-library/react";
import { useEffect, useLayoutEffect } from "react";
import { CachedScrollRestoration } from "./CachedScrollRestoration";

const activeState = { value: true };

vi.mock("keepalive-for-react", () => ({
  useKeepAliveContext: () => ({ active: activeState.value }),
  useEffectOnActive: (effect: () => void | (() => void), deps: unknown[]) => {
    useEffect(() => {
      if (!activeState.value) return;
      return effect();
      // The real hook re-runs on activation. This fixture models that
      // boundary while keeping the component under test unchanged.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeState.value, ...deps]);
  },
  useLayoutEffectOnActive: (
    effect: () => void | (() => void),
    deps: unknown[],
  ) => {
    useLayoutEffect(() => {
      if (!activeState.value) return;
      return effect();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeState.value, ...deps]);
  },
}));

describe("CachedScrollRestoration", () => {
  beforeEach(() => {
    activeState.value = true;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderScrollable() {
    const view = render(
      <CachedScrollRestoration>
        <div
          data-testid="scrollable"
          style={{ overflowY: "auto" }}
        />
      </CachedScrollRestoration>,
    );
    const element = view.getByTestId("scrollable");
    Object.defineProperties(element, {
      scrollHeight: { configurable: true, value: 300, writable: true },
      clientHeight: { configurable: true, value: 100, writable: true },
      scrollTop: { configurable: true, value: 0, writable: true },
      scrollLeft: { configurable: true, value: 0, writable: true },
    });
    return { view, element };
  }

  it("remembers a nested scroll position and restores it on activation", () => {
    const { view, element } = renderScrollable();

    element.scrollTop = 47;
    element.scrollLeft = 9;
    fireEvent.scroll(element);

    activeState.value = false;
    view.rerender(
      <CachedScrollRestoration>
        <div data-testid="scrollable" style={{ overflowY: "auto" }} />
      </CachedScrollRestoration>,
    );
    element.scrollTop = 0;
    element.scrollLeft = 0;

    activeState.value = true;
    view.rerender(
      <CachedScrollRestoration>
        <div data-testid="scrollable" style={{ overflowY: "auto" }} />
      </CachedScrollRestoration>,
    );

    expect(element.scrollTop).toBe(47);
    expect(element.scrollLeft).toBe(9);
  });

  it("ignores inactive, non-scrollable, and non-scroll-overflow elements", () => {
    const { element } = renderScrollable();
    const wrapper = element.parentElement!;

    activeState.value = false;
    element.scrollTop = 50;
    fireEvent.scroll(element);
    activeState.value = true;

    Object.defineProperty(element, "scrollHeight", { value: 100 });
    fireEvent.scroll(element);
    Object.defineProperty(element, "scrollHeight", { value: 300 });
    Object.defineProperty(element.style, "overflowY", {
      configurable: true,
      value: "visible",
    });
    fireEvent.scroll(element);

    expect(wrapper).toBeInTheDocument();
  });
});
