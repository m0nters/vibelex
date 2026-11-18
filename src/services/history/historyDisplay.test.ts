import type { HistoryEntry } from "@/types";
import { getDisplayText } from "./historyDisplay";

describe("getDisplayText", () => {
  it("uses the word and string pronunciation for a dictionary entry", () => {
    const entry = {
      id: "dictionary",
      timestamp: 1,
      translation: {
        word: "run",
        source_language_code: "en",
        translated_language_code: "vi",
        meanings: [
          {
            pronunciation: "/rʌn/",
            part_of_speech: "verb",
            definition: "chạy",
            examples: [{ text: "They run." }],
          },
        ],
      },
    } satisfies HistoryEntry;

    expect(getDisplayText(entry)).toEqual({
      primaryText: "run",
      secondaryText: "/rʌn/",
    });
  });

  it("uses the first available IPA from pronunciation variants", () => {
    const entry = {
      id: "variants",
      timestamp: 1,
      translation: {
        word: "read",
        source_language_code: "en",
        translated_language_code: "vi",
        meanings: [
          {
            pronunciation: {
              UK: { ipa: ["/riːd/"], tts_code: "en-GB" },
              US: { ipa: ["/ɹiːd/"], tts_code: "en-US" },
            },
            part_of_speech: "verb",
            definition: "đọc",
            examples: [{ text: "I read." }],
          },
        ],
      },
    } satisfies HistoryEntry;

    expect(getDisplayText(entry)).toEqual({
      primaryText: "read",
      secondaryText: "/riːd/",
    });
  });

  it("uses the source text for a sentence translation", () => {
    const entry = {
      id: "sentence",
      timestamp: 1,
      translation: {
        text: "Good morning",
        translation: "Chào buổi sáng",
        source_language_code: "en",
        translated_language_code: "vi",
      },
    } satisfies HistoryEntry;

    expect(getDisplayText(entry)).toEqual({
      primaryText: "Good morning",
      secondaryText: "",
    });
  });

  it("returns a safe fallback for an unknown translation shape", () => {
    const entry = {
      id: "unknown",
      timestamp: 1,
      translation: { unexpected: true },
    } as unknown as HistoryEntry;

    expect(getDisplayText(entry)).toEqual({
      primaryText: "Unknown translation",
      secondaryText: "",
    });
  });
});
