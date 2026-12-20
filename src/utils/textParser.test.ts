import type { DictionaryEntry, SentenceTranslation } from "@/types";
import {
  hasPronunciationVariants,
  isDictionaryEntry,
  isSentenceTranslation,
  parseTranslationJSON,
} from "./textParser";

const validDictionaryEntry: DictionaryEntry = {
  word: "run",
  source_language_code: "en",
  translated_language_code: "vi",
  meanings: [
    {
      pronunciation: "/rʌn/",
      part_of_speech: "verb",
      definition: "Di chuyển nhanh bằng chân",
      examples: [{ text: "She runs every morning." }],
    },
  ],
};

const validSentenceTranslation: SentenceTranslation = {
  translation: "Cô ấy chạy mỗi sáng.",
  source_language_code: "en",
  translated_language_code: "vi",
  text: "She runs every morning.",
};

describe("isDictionaryEntry", () => {
  it("returns true for a dictionary entry", () => {
    expect(isDictionaryEntry(validDictionaryEntry)).toBe(true);
  });

  it("returns false for a sentence translation", () => {
    expect(isDictionaryEntry(validSentenceTranslation)).toBe(false);
  });
});

describe("isSentenceTranslation", () => {
  it("returns true for a sentence translation", () => {
    expect(isSentenceTranslation(validSentenceTranslation)).toBe(true);
  });

  it("returns false for a dictionary entry", () => {
    expect(isSentenceTranslation(validDictionaryEntry)).toBe(false);
  });
});

describe("hasPronunciationVariants", () => {
  it("returns true for pronunciation variants", () => {
    const variants = {
      UK: { ipa: ["/rʌn/"], tts_code: "en-GB" },
    };
    expect(hasPronunciationVariants(variants)).toBe(true);
  });

  it("returns false for a plain pronunciation string", () => {
    expect(hasPronunciationVariants("/rʌn/")).toBe(false);
  });

  it("returns false for null", () => {
    expect(hasPronunciationVariants(null as any)).toBe(false);
  });
});

describe("parseTranslationJSON", () => {
  it("parses a valid dictionary entry returned by Gemini", () => {
    const result = parseTranslationJSON(
      JSON.stringify(validDictionaryEntry),
    );

    expect(isDictionaryEntry(result)).toBe(true);
    expect((result as DictionaryEntry).word).toBe("run");
  });

  it("parses a valid sentence translation returned by Gemini", () => {
    const result = parseTranslationJSON(
      JSON.stringify(validSentenceTranslation),
    );

    expect(isSentenceTranslation(result)).toBe(true);
    expect((result as SentenceTranslation).translation).toBe(
      "Cô ấy chạy mỗi sáng.",
    );
  });

  it("throws when Gemini does not return valid JSON", () => {
    expect(() => parseTranslationJSON("not json at all !!!")).toThrow(
      "Failed to parse JSON translation",
    );
  });
});
