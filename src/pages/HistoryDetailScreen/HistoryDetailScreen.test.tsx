import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { toPng } from "html-to-image";
import { chromeMock } from "@/test/chromeMock";
import type { HistoryEntry } from "@/types";
import { HistoryDetailScreen } from "./HistoryDetailScreen";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );
  return { ...actual, useNavigate: () => navigate };
});
vi.mock("html-to-image", () => ({ toPng: vi.fn() }));

const entry: HistoryEntry = {
  id: "history-1",
  timestamp: Date.now(),
  translation: {
    source_language_code: "en",
    translated_language_code: "vi",
    text: "Hello",
    translation: "Xin chào",
  },
};

const renderScreen = (state: unknown) =>
  render(
    <MemoryRouter>
      <HistoryDetailScreen location={{ key: "detail", state } as any} />
    </MemoryRouter>,
  );

describe("HistoryDetailScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    chromeMock.storage.sync.get.mockResolvedValue({ sourceLangCode: "auto" });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("redirects back to history when navigation state has no entry", async () => {
    const { container } = renderScreen(null);
    expect(container).toBeEmptyDOMElement();
    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith("/history", { replace: true }),
    );
  });

  it("renders the translation detail and downloads it as a PNG", async () => {
    const user = userEvent.setup();
    vi.mocked(toPng).mockResolvedValue("data:image/png;base64,abc");
    renderScreen({ entry });

    expect(screen.getByText("history:translationDetail")).toBeInTheDocument();
    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("Xin chào")).toBeInTheDocument();

    await user.click(screen.getByTitle("history:downloadAsPng"));
    await waitFor(() =>
      expect(toPng).toHaveBeenCalledWith(expect.any(HTMLElement), {
        quality: 1,
        pixelRatio: 3,
      }),
    );
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  it("keeps the download action recoverable when image generation fails", async () => {
    const user = userEvent.setup();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(toPng).mockRejectedValue(new Error("canvas failed"));
    renderScreen({ entry });

    const download = screen.getByTitle("history:downloadAsPng");
    await user.click(download);
    await waitFor(() =>
      expect(errorSpy).toHaveBeenCalledWith(
        "Failed to download image:",
        expect.any(Error),
      ),
    );
    expect(download).not.toBeDisabled();
    errorSpy.mockRestore();
  });
});
