import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { vi } from "vitest";
import popupHtml from "../index.html?raw";
import "./main";

const createRoot = vi.hoisted(() => {
  // The root must exist during module evaluation to catch accidental iframe mounts.
  document.body.appendChild(document.createElement("div")).id = "root";
  return vi.fn(() => ({ render: vi.fn() }));
});
vi.mock("react-dom/client", () => ({ createRoot }));
vi.mock("@/config", () => ({ changeLanguage: vi.fn() }));

describe("toolbar popup before React mounts", () => {
  const parsePopup = () =>
    new DOMParser().parseFromString(popupHtml, "text/html");

  afterAll(() => document.getElementById("root")?.remove());

  it("mounts only the toolbar app as soon as the app module runs", () => {
    expect(createRoot).toHaveBeenCalledExactlyOnceWith(
      document.getElementById("root"),
    );
  });

  it("shows the static logo until the first popup screen is attached", () => {
    const popup = parsePopup();
    const loader = popup.querySelector(
      '#root.peer:empty + [role="progressbar"]',
    );
    expect(loader?.classList.contains("peer-has-[.popup-screen]:hidden")).toBe(
      true,
    );
    expect(loader?.getAttribute("aria-label")).toBe("VibeLex");
    expect(loader?.querySelector("img")?.getAttribute("src")).toBe(
      "/icons/icon128.png",
    );
    expect(loader?.querySelector(".logo-shimmer")).not.toBeNull();
  });

  it("reserves the full popup size without waiting for the application bundle", () => {
    const popup = parsePopup();
    expect(popup.documentElement.style.width).toBe("25rem");
    expect(popup.documentElement.style.height).toBe("35.875rem");
    expect(popup.body.style.margin).toBe("0px");
    expect(popup.body.style.height).toBe("100%");
    expect(popup.getElementById("root")?.classList.contains("h-full")).toBe(
      true,
    );
  });

  it.each([
    { saved: "light", systemDark: true, dark: false },
    { saved: "dark", systemDark: false, dark: true },
    { saved: null, systemDark: true, dark: true },
    { saved: null, systemDark: false, dark: false },
  ])(
    "applies the initial theme for saved=$saved and systemDark=$systemDark",
    ({ saved, systemDark, dark }) => {
      const popup = parsePopup();
      const script = popup.head.querySelector("script[src='/popup-theme.js']");
      expect(script?.matches(":not([async], [defer], [type=module])")).toBe(
        true,
      );

      runInNewContext(readFileSync("public/popup-theme.js", "utf8"), {
        document: popup,
        localStorage: {
          getItem: (key: string) => (key === "theme" ? saved : null),
        },
        window: { matchMedia: () => ({ matches: systemDark }) },
      });

      expect(popup.documentElement.classList.contains("dark")).toBe(dark);
    },
  );
});
