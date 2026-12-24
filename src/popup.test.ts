import { vi } from "vitest";
import popupHtml from "../index.html?raw";
import "./popup";

const startApp = vi.hoisted(() => vi.fn());
vi.mock("./main", () => {
  startApp();
  return {};
});

it("lets the HTML popup load before starting the app bundle", async () => {
  const popup = new DOMParser().parseFromString(popupHtml, "text/html");
  const modules = popup.querySelectorAll('script[type="module"]');
  expect(modules).toHaveLength(1);
  expect(modules[0].getAttribute("src")).toBe("/src/popup.ts");
  expect(startApp).not.toHaveBeenCalled();

  window.dispatchEvent(new Event("load"));
  await vi.dynamicImportSettled();
  expect(startApp).toHaveBeenCalledOnce();
});
