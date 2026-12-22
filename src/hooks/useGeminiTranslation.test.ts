import { renderHook, act, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { useGeminiTranslation } from "./useGeminiTranslation";
import { processTranslation } from "@/services";
import { chromeMock } from "@/test/chromeMock";
import { AppException } from "@/types";

// ─── Module Mocks ─────────────────────────────────────────────────────────────

vi.mock("@/services", () => ({
  processTranslation: vi.fn(),
}));

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const SENTENCE_OBJ = {
  translation: "Xin chào thế giới",
  source_language_code: "en",
  translated_language_code: "vi",
  text: "Hello world",
};

const DICTIONARY_OBJ = {
  word: "cat",
  source_language_code: "en",
  translated_language_code: "vi",
  meanings: [
    {
      pronunciation: "/kæt/",
      part_of_speech: "noun",
      definition: "con mèo",
      examples: [{ text: "The cat is sleeping." }],
    },
  ],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Support both the callback and Promise forms of chrome.storage.sync.get.
const mockSyncGet = (data: Record<string, string> = {}) => {
  chromeMock.storage.sync.get.mockImplementation((_keys, callback) => {
    if (!callback) return Promise.resolve(data);
    callback(data);
  });
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("useGeminiTranslation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: storage returns nothing (no saved language prefs)
    mockSyncGet();
  });

  // ─── Initial State ────────────────────────────────────────────────────────

  describe("initial state", () => {
    it("initializes with empty text, no translation, not loading, no error", () => {
      const { result } = renderHook(() => useGeminiTranslation());

      expect(result.current.result).toEqual({
        text: "",
        translation: undefined,
        loading: false,
        error: undefined,
      });
    });

    it("initializes with the default language codes", () => {
      const { result } = renderHook(() => useGeminiTranslation());

      expect(result.current.translatedLangCode).toBe("en");
      expect(result.current.sourceLangCode).toBe("auto");
    });
  });

  // ─── Language Loading ─────────────────────────────────────────────────────

  describe("language loading from storage", () => {
    it("loads saved language codes from chrome.storage.sync on mount", async () => {
      mockSyncGet({
        translatedLangCode: "vi",
        sourceLangCode: "en",
      });

      const { result } = renderHook(() => useGeminiTranslation());

      await waitFor(() => {
        expect(result.current.translatedLangCode).toBe("vi");
        expect(result.current.sourceLangCode).toBe("en");
      });
    });

    it("keeps default codes if storage has no saved prefs", async () => {
      mockSyncGet(); // No data

      const { result } = renderHook(() => useGeminiTranslation());

      await waitFor(() => {
        expect(result.current.translatedLangCode).toBe("en");
        expect(result.current.sourceLangCode).toBe("auto");
      });
    });
  });

  // ─── translateText: loading state ─────────────────────────────────────────

  describe("translateText — loading state", () => {
    it("sets loading: true and stores text when translation starts", async () => {
      // Make processTranslation never resolve (hang) so we can inspect mid-flight
      vi.mocked(processTranslation).mockReturnValue(new Promise(() => {}));

      const { result } = renderHook(() => useGeminiTranslation());

      act(() => {
        result.current.translateText("Hello world");
      });

      expect(result.current.result.loading).toBe(true);
      expect(result.current.result.text).toBe("Hello world");
      expect(result.current.result.error).toBeUndefined();
    });
  });

  // ─── translateText: success ───────────────────────────────────────────────

  describe("translateText — success", () => {
    it("sets translation and clears loading on sentence translation", async () => {
      vi.mocked(processTranslation).mockResolvedValue(SENTENCE_OBJ);

      const { result } = renderHook(() => useGeminiTranslation());

      await act(async () => {
        await result.current.translateText("Hello world");
      });

      expect(result.current.result.loading).toBe(false);
      expect(result.current.result.error).toBeUndefined();

      const translation = result.current.result.translation as any;
      expect(translation.translation).toBe("Xin chào thế giới");
      expect(translation.text).toBe("Hello world");
    });

    it("sets translation and clears loading on dictionary entry", async () => {
      vi.mocked(processTranslation).mockResolvedValue(DICTIONARY_OBJ);

      const { result } = renderHook(() => useGeminiTranslation());

      await act(async () => {
        await result.current.translateText("cat");
      });

      expect(result.current.result.loading).toBe(false);
      expect(result.current.result.error).toBeUndefined();

      const translation = result.current.result.translation as any;
      expect(translation.word).toBe("cat");
    });
  });

  // ─── translateText: errors ────────────────────────────────────────────────

  describe("translateText — error handling", () => {
    it("sets error and clears loading when processTranslation throws an AppException", async () => {
      const appError = new AppException({
        code: "API_KEY_INVALID",
        data: { message: "Bad key" },
      });
      vi.mocked(processTranslation).mockRejectedValue(appError);

      const { result } = renderHook(() => useGeminiTranslation());

      await act(async () => {
        await result.current.translateText("Hello world");
      });

      expect(result.current.result.loading).toBe(false);
      expect(result.current.result.error).toBeInstanceOf(AppException);
      expect(result.current.result.error?.code).toBe("API_KEY_INVALID");
      expect(result.current.result.translation).toBeUndefined();
    });

    it("wraps a generic Error as GENERAL_ERROR AppException", async () => {
      vi.mocked(processTranslation).mockRejectedValue(
        new Error("Network timeout"),
      );

      const { result } = renderHook(() => useGeminiTranslation());

      await act(async () => {
        await result.current.translateText("Hello world");
      });

      expect(result.current.result.loading).toBe(false);
      expect(result.current.result.error).toBeInstanceOf(AppException);
      expect(result.current.result.error?.code).toBe("GENERAL_ERROR");
      expect(result.current.result.error?.data?.message).toBe(
        "Network timeout",
      );
    });

    it("does not replace the active request with an AbortError", async () => {
      let rejectFirst!: (error: Error) => void;
      const firstRequest = new Promise<never>((_, reject) => {
        rejectFirst = reject;
      });
      vi.mocked(processTranslation)
        .mockReturnValueOnce(firstRequest)
        .mockResolvedValueOnce(SENTENCE_OBJ);

      const { result } = renderHook(() => useGeminiTranslation());

      await act(async () => {
        result.current.translateText("first");
        await Promise.resolve();
      });
      const firstSignal = vi.mocked(processTranslation).mock.calls[0][3];

      await act(async () => {
        await result.current.translateText("second");
      });

      expect(firstSignal?.aborted).toBe(true);
      expect(result.current.result.text).toBe("second");
      expect(result.current.result.error).toBeUndefined();

      await act(async () => {
        rejectFirst(new DOMException("aborted", "AbortError"));
      });
    });
  });

  describe("language changes", () => {
    it("persists a target language and re-translates existing text", async () => {
      const stored = { translatedLangCode: "vi", sourceLangCode: "en" };
      mockSyncGet(stored);
      chromeMock.storage.sync.set.mockResolvedValue(undefined);
      vi.mocked(processTranslation).mockResolvedValue(SENTENCE_OBJ);

      const { result } = renderHook(() => useGeminiTranslation());
      await waitFor(() => expect(result.current.translatedLangCode).toBe("vi"));

      await act(async () => {
        await result.current.translateText("Hello world");
      });
      vi.mocked(processTranslation).mockClear();

      await act(async () => {
        await result.current.changeTargetLang("ja");
      });

      expect(result.current.translatedLangCode).toBe("ja");
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        translatedLangCode: "ja",
      });
      expect(processTranslation).toHaveBeenCalledWith(
        "Hello world",
        "vi",
        "en",
        expect.any(AbortSignal),
      );
    });

    it("persists a source language without translating when no text exists", async () => {
      chromeMock.storage.sync.set.mockResolvedValue(undefined);
      const { result } = renderHook(() => useGeminiTranslation());

      await act(async () => {
        await result.current.changeSourceLang("fr");
      });

      expect(result.current.sourceLangCode).toBe("fr");
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        sourceLangCode: "fr",
      });
      expect(processTranslation).not.toHaveBeenCalled();
    });

    it("keeps the selected language even when persistence fails", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      chromeMock.storage.sync.set.mockRejectedValue(
        new Error("storage unavailable"),
      );
      const { result } = renderHook(() => useGeminiTranslation());

      await act(async () => {
        await result.current.changeSourceLang("de");
      });

      expect(result.current.sourceLangCode).toBe("de");
      expect(errorSpy).toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });
});
