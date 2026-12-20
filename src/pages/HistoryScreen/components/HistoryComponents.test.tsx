import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { useState } from "react";
import { vi } from "vitest";
import {
  clearHistory,
  getDisplayText,
  removeHistoryEntries,
  removeHistoryEntry,
  togglePinEntry,
} from "@/services";
import type { HistoryEntry } from "@/types";
import { HistoryBulkActions } from "./HistoryBulkActions";
import { HistoryFilters } from "./HistoryFilters";
import { HistoryHeader } from "./HistoryHeader";
import { HistoryList } from "./HistoryList";
import { HistoryStorageInfo } from "./HistoryStorageInfo";

vi.mock("@/services", () => ({
  clearHistory: vi.fn(),
  getDisplayText: vi.fn(),
  removeHistoryEntries: vi.fn(),
  removeHistoryEntry: vi.fn(),
  togglePinEntry: vi.fn(),
}));

const entries: HistoryEntry[] = [
  {
    id: "one",
    timestamp: Date.now(),
    translation: {
      text: "alpha",
      translation: "first",
      source_language_code: "en",
      translated_language_code: "vi",
    },
  },
  {
    id: "two",
    timestamp: Date.now() - 1_000,
    translation: {
      text: "beta",
      translation: "second",
      source_language_code: "en",
      translated_language_code: "vi",
    },
  },
  {
    id: "three",
    timestamp: Date.now() - 2_000,
    translation: {
      text: "gamma",
      translation: "third",
      source_language_code: "en",
      translated_language_code: "vi",
    },
  },
];

const renderInRouter = (element: React.ReactElement) =>
  render(<MemoryRouter>{element}</MemoryRouter>);

describe("history screen components", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clearHistory).mockResolvedValue(undefined);
    vi.mocked(removeHistoryEntries).mockResolvedValue(undefined);
    vi.mocked(removeHistoryEntry).mockResolvedValue(undefined);
    vi.mocked(togglePinEntry).mockResolvedValue(undefined);
    vi.mocked(getDisplayText).mockImplementation((entry: HistoryEntry) => ({
      primaryText: entry.translation.text ?? "",
      secondaryText: entry.translation.translation,
    }));
  });

  it("toggles date and alphabet sort directions", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(<HistoryFilters sortBy="date_desc" onSortChange={onSortChange} />);

    await user.click(screen.getByRole("button", { name: /common:date/ }));
    expect(onSortChange).toHaveBeenLastCalledWith("date_asc");
    await user.click(screen.getByRole("button", { name: /common:alphabet/ }));
    expect(onSortChange).toHaveBeenLastCalledWith("alphabet_asc");

    render(
      <HistoryFilters sortBy="alphabet_asc" onSortChange={onSortChange} />,
    );
    await user.click(
      screen.getAllByRole("button", { name: /common:alphabet/ }).at(-1)!,
    );
    expect(onSortChange).toHaveBeenLastCalledWith("alphabet_desc");
  });

  it("updates and clears the search query, then confirms clearing history", async () => {
    const user = userEvent.setup();
    const onCleared = vi.fn();
    function SearchHarness() {
      const [searchQuery, setSearchQuery] = useState("alpha");
      return (
        <HistoryHeader
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          hasEntries={true}
          onCleared={onCleared}
        />
      );
    }
    renderInRouter(<SearchHarness />);

    const input = screen.getByDisplayValue("alpha");
    await user.clear(input);
    await user.type(input, "beta");
    await user.click(screen.getByTitle("Clear search"));
    expect(screen.getByDisplayValue("")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "history:clearAll" }));
    await user.click(
      screen.getAllByRole("button", { name: "history:clearAll" }).at(-1)!,
    );
    await waitFor(() => expect(clearHistory).toHaveBeenCalledTimes(1));
    expect(onCleared).toHaveBeenCalledTimes(1);
  });

  it("navigates from the storage summary only when it is not the statistics view", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const { rerender } = render(
      <HistoryStorageInfo
        historyEntryCount={3}
        historySize="1.25"
        historySizeUnit="KB"
        isFromStatistics={false}
        onNavigateToStatistics={onNavigate}
      />,
    );

    await user.click(screen.getByTitle("statistics:statistics"));
    expect(onNavigate).toHaveBeenCalledTimes(1);
    rerender(
      <HistoryStorageInfo
        historyEntryCount={3}
        historySize="1.25"
        historySizeUnit="KB"
        isFromStatistics={true}
        onNavigateToStatistics={onNavigate}
      />,
    );
    expect(screen.getByTitle("history:storageUsage")).toBeInTheDocument();
  });

  it("deletes selected entries and clears all entries through the confirmation dialog", async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();
    const { rerender } = render(
      <HistoryBulkActions
        selectedEntries={new Set(["one", "two"])}
        totalCount={3}
        onSelectAll={vi.fn()}
        onDeleted={onDeleted}
      />,
    );

    await user.click(screen.getAllByRole("button")[1]);
    await user.click(
      screen.getByRole("button", { name: "history:deleteSelected" }),
    );
    await waitFor(() =>
      expect(removeHistoryEntries).toHaveBeenCalledWith(["one", "two"]),
    );
    expect(onDeleted).toHaveBeenCalledWith(["one", "two"]);

    onDeleted.mockClear();
    rerender(
      <HistoryBulkActions
        selectedEntries={new Set(["one", "two"])}
        totalCount={2}
        onSelectAll={vi.fn()}
        onDeleted={onDeleted}
      />,
    );
    await user.click(screen.getAllByRole("button")[1]);
    await user.click(screen.getByRole("button", { name: "history:clearAll" }));
    await waitFor(() => expect(clearHistory).toHaveBeenCalledTimes(1));
    expect(onDeleted).toHaveBeenCalledWith();
  });

  it("supports opening entries, removing or pinning them, and shift-range selection", async () => {
    const user = userEvent.setup();
    const setSelectedEntries = vi.fn();
    const customNavigate = vi.fn();
    const onEntryRemoved = vi.fn();
    const onEntryModified = vi.fn();
    renderInRouter(
      <HistoryList
        entries={entries}
        selectedEntries={new Set()}
        setSelectedEntries={setSelectedEntries}
        searchQuery=""
        isLoading={false}
        onEntryRemoved={onEntryRemoved}
        onEntryModified={onEntryModified}
        onLanguageBadgeClick={vi.fn()}
        customNavigate={customNavigate}
      />,
    );

    await user.click(screen.getByText("alpha"));
    expect(customNavigate).toHaveBeenCalledWith("/history/one", {
      state: { entry: entries[0] },
    });

    const checkboxes = screen.getAllByTitle("history:selectEntry");
    await user.click(checkboxes[0]);
    fireEvent.click(screen.getAllByTitle("history:selectEntry")[1], {
      shiftKey: true,
    });
    expect(setSelectedEntries).toHaveBeenCalled();

    await user.click(screen.getAllByTitle("history:pinEntry")[0]);
    await waitFor(() => expect(togglePinEntry).toHaveBeenCalledWith("one"));
    expect(onEntryModified).toHaveBeenCalledTimes(1);

    await user.click(screen.getAllByTitle("history:removeEntry")[0]);
    await waitFor(() => expect(removeHistoryEntry).toHaveBeenCalledWith("one"));
    expect(onEntryRemoved).toHaveBeenCalledWith(["one"]);
  });

  it("renders loading and both empty-history states", () => {
    const setSelectedEntries = vi.fn();
    const commonProps = {
      entries: [],
      selectedEntries: new Set<string>(),
      setSelectedEntries,
      isLoading: true,
      onEntryRemoved: vi.fn(),
      onEntryModified: vi.fn(),
      onLanguageBadgeClick: vi.fn(),
      customNavigate: vi.fn(),
    };
    const { rerender } = render(
      <HistoryList {...commonProps} searchQuery="" />,
    );
    expect(screen.getByText("common:loading")).toBeInTheDocument();
    rerender(<HistoryList {...commonProps} isLoading={false} searchQuery="" />);
    expect(screen.getByText("history:emptyHistory")).toBeInTheDocument();
    rerender(
      <HistoryList {...commonProps} isLoading={false} searchQuery="term" />,
    );
    expect(screen.getByText("history:noSearchResults")).toBeInTheDocument();
  });
});
