import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { chromeMock } from "@/test/chromeMock";
import { AppException } from "@/types";
import { DictionaryPopup } from "./DictionaryPopup";

const changeLanguage = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const updatePopupHeight = vi.hoisted(() => vi.fn());
const ttsStop = vi.hoisted(() => vi.fn());
const useDarkMode = vi.hoisted(() => vi.fn());
const useGeminiTranslation = vi.hoisted(() => vi.fn());

vi.mock("@/config", () => ({ changeLanguage }));
vi.mock("@/utils", () => ({ updatePopupHeight }));
vi.mock("@/services", () => ({ ttsService: { stop: ttsStop } }));
vi.mock("@/hooks", () => ({ useDarkMode, useGeminiTranslation }));
vi.mock("../TranslationRenderer", () => ({
  TranslationRenderer: ({ translation }: { translation: any }) => (
    <div data-testid="translation-renderer">
      {translation.translation ?? translation.word ?? "rendered"}
    </div>
  ),
}));

const baseHookState = () => ({
  result: {
    text: "",
    loading: false,
    translation: undefined,
    error: undefined,
  },
  sourceLangCode: "auto",
  translatedLangCode: "vi",
  translateText: vi.fn(),
  changeSourceLang: vi.fn(),
  changeTargetLang: vi.fn(),
});

describe("DictionaryPopup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useDarkMode.mockReturnValue({ isDarkMode: false, toggleDarkMode: vi.fn() });
    useGeminiTranslation.mockReturnValue(baseHookState());
    vi.spyOn(window.parent, "postMessage").mockImplementation(() => {});
    chromeMock.storage.sync.get.mockResolvedValue({});
  });

  it("signals readiness, measures height, and asks the user to select text when idle", () => {
    render(<DictionaryPopup />);

    expect(window.parent.postMessage).toHaveBeenCalledWith(
      { type: "POPUP_READY" },
      "*",
    );
    expect(screen.getByText("popup:selectTextToTranslate")).toBeInTheDocument();
    expect(updatePopupHeight).toHaveBeenCalled();
  });

  it("shows the loading timer tip after ten seconds", async () => {
    vi.useFakeTimers();
    useGeminiTranslation.mockReturnValue({
      ...baseHookState(),
      result: {
        text: "hello",
        loading: true,
        translation: undefined,
        error: undefined,
      },
    });
    render(<DictionaryPopup />);

    expect(screen.getByText("common:loading")).toBeInTheDocument();
    expect(screen.getByText("0.0s")).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByText("popup:loadingTip")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("maps text-too-long errors and retries the current text", async () => {
    const translateText = vi.fn();
    useGeminiTranslation.mockReturnValue({
      ...baseHookState(),
      result: {
        text: "a long sentence",
        loading: false,
        translation: undefined,
        error: new AppException({
          code: "TEXT_TOO_LONG",
          data: { wordCount: "101" },
        }),
      },
      translateText,
    });
    const user = userEvent.setup();
    render(<DictionaryPopup />);

    expect(screen.getByText("errors:textTooLong")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button").at(-1)!);
    expect(translateText).toHaveBeenCalledWith("a long sentence");
  }, 15_000);

  it("maps API-key and general errors without calling a live translation API", () => {
    const apiKeyError = new AppException({ code: "API_KEY_MISSING" });
    useGeminiTranslation.mockReturnValue({
      ...baseHookState(),
      result: {
        text: "hello",
        loading: false,
        translation: undefined,
        error: apiKeyError,
      },
    });
    const { rerender } = render(<DictionaryPopup />);
    expect(screen.getByText("errors:apiKeyMissing")).toBeInTheDocument();

    const generalError = new AppException({
      code: "GENERAL_ERROR",
      data: { message: "offline" },
    });
    useGeminiTranslation.mockReturnValue({
      ...baseHookState(),
      result: {
        text: "hello",
        loading: false,
        translation: undefined,
        error: generalError,
      },
    });
    rerender(<DictionaryPopup />);
    expect(screen.getByText("offline")).toBeInTheDocument();
  });

  it("renders a translation and handles cross-context messages and close", async () => {
    const translateText = vi.fn();
    useGeminiTranslation.mockReturnValue({
      ...baseHookState(),
      result: {
        text: "hello",
        loading: false,
        translation: { translation: "xin chao" },
        error: undefined,
      },
      translateText,
    });
    const user = userEvent.setup();
    render(<DictionaryPopup />);

    expect(screen.getByTestId("translation-renderer")).toHaveTextContent(
      "xin chao",
    );
    fireEvent(
      window,
      new MessageEvent("message", {
        data: { type: "TRANSLATE_TEXT", appLanguage: "vi", text: "hello" },
      }),
    );
    await waitFor(() => {
      expect(changeLanguage).toHaveBeenCalledWith("vi");
      expect(translateText).toHaveBeenCalledWith("hello");
    });
    fireEvent(
      window,
      new MessageEvent("message", {
        data: { type: "LANGUAGE_CHANGED", language: "en" },
      }),
    );
    fireEvent(
      window,
      new MessageEvent("message", {
        data: { type: "PARENT_CLOSING_POPUP" },
      }),
    );
    expect(ttsStop).toHaveBeenCalled();

    await user.click(screen.getAllByRole("button")[1]);
    expect(window.parent.postMessage).toHaveBeenCalledWith(
      { type: "POPUP_CLOSE_BUTTON_CLICKED" },
      "*",
    );
  });
});
