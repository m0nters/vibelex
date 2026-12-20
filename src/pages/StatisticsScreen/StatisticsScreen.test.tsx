import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { getLanguageStatistics } from "@/services";
import { StatisticsScreen } from "./StatisticsScreen";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("@/services", () => ({ getLanguageStatistics: vi.fn() }));

const renderScreen = () =>
  render(
    <MemoryRouter>
      <StatisticsScreen />
    </MemoryRouter>,
  );

describe("StatisticsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getLanguageStatistics).mockResolvedValue({
      totalEntries: 5,
      sourceLanguages: [
        { languageCode: "en", count: 3, percentage: 60 },
        { languageCode: "ja", count: 2, percentage: 40 },
      ],
      targetLanguages: [{ languageCode: "vi", count: 5, percentage: 100 }],
    });
  });

  it("loads source and target distributions and navigates with a language filter", async () => {
    const user = userEvent.setup();
    renderScreen();

    await waitFor(() => {
      expect(screen.getByText("5")).toBeInTheDocument();
      expect(screen.getAllByText("languages:en").length).toBeGreaterThan(0);
      expect(screen.getByText("60.0%")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: "statistics:targetLanguages" }),
    );
    expect(screen.getAllByText("languages:vi").length).toBeGreaterThan(0);
    await user.click(screen.getAllByText("languages:vi").at(-1)!);
    expect(navigate).toHaveBeenCalledWith("/history", {
      state: {
        searchQueryForStatistics: "target:vi",
        fromStatistics: true,
      },
    });
  });

  it("renders an empty statistics result without stale language rows", async () => {
    vi.mocked(getLanguageStatistics).mockResolvedValueOnce({
      sourceLanguages: [],
      targetLanguages: [],
      totalEntries: 0,
    });
    renderScreen();

    await waitFor(() =>
      expect(
        screen.getByText("statistics:totalTranslations"),
      ).toBeInTheDocument(),
    );
    expect(screen.getAllByText("0").length).toBe(2);
    expect(screen.queryByText("languages:en")).not.toBeInTheDocument();
  });

  it("recovers from a statistics loading error", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getLanguageStatistics).mockRejectedValueOnce(
      new Error("read failed"),
    );
    renderScreen();

    await waitFor(() =>
      expect(
        screen.getByText("statistics:totalTranslations"),
      ).toBeInTheDocument(),
    );
    expect(screen.getAllByText("0").length).toBe(2);
    expect(errorSpy).toHaveBeenCalledWith(
      "Failed to load statistics data:",
      expect.any(Error),
    );
    errorSpy.mockRestore();
  });
});
