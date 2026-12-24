import { act, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { chromeMock } from "@/test/chromeMock";
import App from "./App";

const translation = vi.hoisted(() => ({
  ready: true,
  i18n: { language: "en" },
}));
vi.mock("react-i18next", () => ({ useTranslation: () => translation }));
vi.mock("@/config", () => ({ changeLanguage: vi.fn() }));
vi.mock("@/pages", () => ({
  ApiKeyScreen: () => <div>Setup</div>,
  MainScreen: () => <div>Settings</div>,
  HistoryScreen: () => null,
  HistoryDetailScreen: () => null,
  StatisticsScreen: () => null,
}));

describe("toolbar startup", () => {
  afterEach(() => {
    translation.ready = true;
    chromeMock.storage.sync.get.mockReset();
    vi.restoreAllMocks();
  });

  it("keeps the root empty until it knows whether to show setup", async () => {
    chromeMock.storage.sync.get.mockResolvedValueOnce({
      geminiApiKey: "saved",
    });
    const { container } = render(<App />);
    expect(container).toBeEmptyDOMElement();
    const screenContent = await screen.findByText("Settings");
    expect(screenContent.closest(".popup-screen")).toBeInTheDocument();
  });

  it("waits for translated labels before showing setup", async () => {
    translation.ready = false;
    const settings = Promise.resolve({});
    chromeMock.storage.sync.get.mockReturnValueOnce(settings);
    const { container, rerender } = render(<App />);
    await act(async () => {
      await settings;
    });
    expect(container).toBeEmptyDOMElement();

    translation.ready = true;
    rerender(<App />);
    expect(await screen.findByText("Setup")).toBeInTheDocument();
  });

  it("shows setup if settings cannot be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    chromeMock.storage.sync.get.mockRejectedValueOnce(new Error("unavailable"));
    render(<App />);
    expect(await screen.findByText("Setup")).toBeInTheDocument();
  });
});
