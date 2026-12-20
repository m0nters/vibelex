import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { useDebounce } from "@/hooks";
import {
  clearHistory,
  getDisplayText,
  getHistoryEntryStatistics,
  removeHistoryEntries,
  removeHistoryEntry,
  searchHistory,
  togglePinEntry,
} from "@/services";
import type { HistoryEntry } from "@/types";
import { HistoryScreen } from "./HistoryScreen";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("@/hooks", () => ({ useDebounce: vi.fn() }));
vi.mock("@/services", () => ({
  clearHistory: vi.fn(),
  getDisplayText: vi.fn(),
  getHistoryEntryStatistics: vi.fn(),
  removeHistoryEntries: vi.fn(),
  removeHistoryEntry: vi.fn(),
  searchHistory: vi.fn(),
  togglePinEntry: vi.fn(),
}));

const entries: HistoryEntry[] = [
  {
    id: "one",
    timestamp: 1_000,
    pinnedAt: 4_000,
    translation: {
      text: "alpha",
      translation: "first",
      source_language_code: "en",
      translated_language_code: "vi",
    },
  },
  {
    id: "two",
    timestamp: 3_000,
    translation: {
      text: "beta",
      translation: "second",
      source_language_code: "en",
      translated_language_code: "vi",
    },
  },
  {
    id: "three",
    timestamp: 2_000,
    translation: {
      text: "gamma",
      translation: "third",
      source_language_code: "fr",
      translated_language_code: "vi",
    },
  },
];

const location = (state: unknown = null, key = "history") =>
  ({ key, state }) as any;

const renderScreen = (state?: unknown) =>
  render(
    <MemoryRouter>
      <HistoryScreen location={location(state)} />
    </MemoryRouter>,
  );

describe("HistoryScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDebounce).mockImplementation((value) => value);
    vi.mocked(searchHistory).mockResolvedValue(entries);
    vi.mocked(getHistoryEntryStatistics).mockImplementation((items) =>
      items.length
        ? {
            historyEntryCount: items.length,
            historySize: "1.00",
            historySizeUnit: "KB",
          }
        : null,
    );
    vi.mocked(getDisplayText).mockImplementation((entry: HistoryEntry) => ({
      primaryText: entry.translation.text ?? "",
      secondaryText: entry.translation.translation,
    }));
    vi.mocked(clearHistory).mockResolvedValue(undefined);
    vi.mocked(removeHistoryEntries).mockResolvedValue(undefined);
    vi.mocked(removeHistoryEntry).mockResolvedValue(undefined);
    vi.mocked(togglePinEntry).mockResolvedValue(undefined);
  });

  it("loads entries with pinned entries first and changes sort order", async () => {
    const user = userEvent.setup();
    renderScreen();

    await waitFor(() => expect(screen.getByText("alpha")).toBeInTheDocument());
    const headings = () =>
      screen
        .getAllByRole("heading")
        .slice(1)
        .map((heading) => heading.textContent);
    expect(headings()).toEqual(["alpha", "beta", "gamma"]);

    await user.click(screen.getByRole("button", { name: /common:date/ }));
    expect(headings()).toEqual(["alpha", "gamma", "beta"]);
    await user.click(screen.getByRole("button", { name: /common:alphabet/ }));
    expect(headings()).toEqual(["alpha", "beta", "gamma"]);
  }, 15_000);

  it("turns a language badge click into a search operator and avoids duplicates", async () => {
    const user = userEvent.setup();
    renderScreen();
    await waitFor(() => expect(screen.getByText("alpha")).toBeInTheDocument());

    await user.click(screen.getAllByTitle("history:searchBySourceLanguage")[0]);
    await waitFor(() =>
      expect(searchHistory).toHaveBeenLastCalledWith("source:en"),
    );
    await user.click(screen.getAllByTitle("history:searchBySourceLanguage")[0]);
    expect(searchHistory).toHaveBeenLastCalledWith("source:en");
  }, 15_000);

  it("selects all with Ctrl+A and performs a partial bulk delete", async () => {
    const user = userEvent.setup();
    renderScreen();
    await waitFor(() => expect(screen.getByText("alpha")).toBeInTheDocument());

    await user.click(screen.getAllByTitle("history:selectEntry")[0]);
    fireEvent.keyDown(window, { key: "a", ctrlKey: true });
    await waitFor(() =>
      expect(screen.getAllByTitle("history:deselectEntry")).toHaveLength(3),
    );

    await user.click(screen.getAllByTitle("history:deselectEntry")[0]);
    const deleteButton = screen
      .getAllByRole("button")
      .find(
        (button) =>
          button.className.includes("h-fit") &&
          Boolean(button.querySelector("svg.lucide-trash-2")),
      )!;
    await user.click(deleteButton);
    await user.click(
      screen.getByRole("button", { name: "history:deleteSelected" }),
    );

    await waitFor(() =>
      expect(removeHistoryEntries).toHaveBeenCalledWith(["two", "three"]),
    );
    expect(screen.queryByText("beta")).not.toBeInTheDocument();
    expect(screen.getByText("alpha")).toBeInTheDocument();
  }, 15_000);

  it("uses the statistics link and applies a search query supplied by statistics", async () => {
    const user = userEvent.setup();
    renderScreen({
      fromStatistics: true,
      searchQueryForStatistics: "target:vi",
    });

    await waitFor(() =>
      expect(searchHistory).toHaveBeenCalledWith("target:vi"),
    );
    expect(screen.getByDisplayValue("target:vi")).toBeInTheDocument();

    renderScreen();
    await waitFor(() => expect(screen.getByText("alpha")).toBeInTheDocument());
    await user.click(screen.getByTitle("statistics:statistics"));
    expect(navigate.mock.calls.some(([path]) => path === "/statistics")).toBe(
      true,
    );
  }, 15_000);
});
