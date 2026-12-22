import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { chromeMock } from "@/test/chromeMock";
import type {
  DictionaryEntry,
  ParsedTranslation,
  SentenceTranslation,
} from "@/types";
import { TranslationRenderer } from "./TranslationRenderer";

const dictionaryEntry: DictionaryEntry = {
  source_language_code: "en",
  translated_language_code: "vi",
  source_language_main_country_code: "us",
  translated_language_main_country_code: "vn",
  source_tts_language_code: "en-US",
  translated_tts_language_code: "vi-VN",
  word: "run",
  verb_forms: [
    { label: "past", form: "ran" },
    { label: "participle", form: "running" },
  ],
  meanings: [
    {
      pronunciation: "/rʌn/",
      part_of_speech: "verb",
      definition: "move quickly",
      note: "**common** usage",
      examples: [
        {
          text: "They **run** every morning.",
          pronunciation: "deɪ rʌn",
          translation: "Họ chạy mỗi sáng.",
        },
      ],
      synonyms: { label: "synonyms", items: ["sprint", "race"] },
      idioms: {
        label: "idioms",
        items: [
          {
            idiom: "run out",
            meaning: "have none left",
            examples: [
              {
                text: "We ran out.",
                pronunciation: "wɪ ran aʊt",
                translation: "Hết rồi.",
              },
            ],
          },
        ],
      },
      phrasal_verbs: {
        label: "phrasal verbs",
        items: [
          {
            phrasal_verb: "run into",
            meaning: "meet unexpectedly",
            examples: [
              { text: "I ran into her.", translation: "Tôi gặp cô ấy." },
            ],
          },
        ],
      },
    },
  ],
};

const sentenceTranslation: SentenceTranslation = {
  source_language_code: "en",
  translated_language_code: "vi",
  source_language_main_country_code: "us",
  translated_language_main_country_code: "vn",
  source_tts_language_code: "en-US",
  translated_tts_language_code: "vi-VN",
  text: "Hello **world**",
  translation: "Xin chào thế giới",
};

describe("TranslationRenderer", () => {
  beforeEach(() => {
    chromeMock.storage.sync.get.mockResolvedValue({ sourceLangCode: "auto" });
  });

  it("renders dictionary fields including verb forms and nested meaning fields", async () => {
    render(<TranslationRenderer translation={dictionaryEntry} />);

    expect(screen.getByRole("heading", { name: "run" })).toBeInTheDocument();
    expect(screen.getByText("VERB FORMS")).toBeInTheDocument();
    expect(screen.getByText("running")).toBeInTheDocument();
    expect(screen.getByText("verb")).toBeInTheDocument();
    expect(screen.getByText("move quickly")).toBeInTheDocument();
    expect(screen.getByText("synonyms")).toBeInTheDocument();
    expect(screen.getByText("sprint")).toBeInTheDocument();
    expect(screen.getByText("idioms")).toBeInTheDocument();
    expect(screen.getByText("run out")).toBeInTheDocument();
    expect(screen.getByText("phrasal verbs")).toBeInTheDocument();
    expect(screen.getByText("run into")).toBeInTheDocument();
    await waitFor(() =>
      expect(chrome.storage.sync.get).toHaveBeenCalledWith("sourceLangCode"),
    );
  });

  it("renders pronunciation variants and keeps unknown variant styling usable", () => {
    const variantEntry: DictionaryEntry = {
      ...dictionaryEntry,
      meanings: [
        {
          ...dictionaryEntry.meanings[0],
          pronunciation: {
            UK: { ipa: ["/rʌn/"], tts_code: "en-GB" },
            US: { ipa: ["/rʌn/", "/rən/"], tts_code: "en-US" },
            XX: { ipa: ["/rʊn/"], tts_code: "xx" },
          },
          examples: [],
          synonyms: undefined,
          idioms: undefined,
          phrasal_verbs: undefined,
        },
      ],
    };
    render(<TranslationRenderer translation={variantEntry} />);

    expect(screen.getByText("UK")).toBeInTheDocument();
    expect(screen.getByText("US")).toBeInTheDocument();
    expect(screen.getByText("XX")).toBeInTheDocument();
    expect(screen.getAllByText("/rʌn/")).toHaveLength(2);
    expect(screen.getByText("/rən/")).toBeInTheDocument();
  });

  it("renders sentence translations and omits the source banner in history detail", () => {
    const { rerender } = render(
      <TranslationRenderer translation={sentenceTranslation} />,
    );
    expect(screen.getByText(/Hello/)).toBeInTheDocument();
    expect(screen.getByText("Xin chào thế giới")).toBeInTheDocument();
    expect(screen.getByText("popup:sourceLanguage:")).toBeInTheDocument();

    rerender(
      <TranslationRenderer
        translation={sentenceTranslation}
        isHistoryDetailView
      />,
    );
    expect(screen.queryByText("popup:sourceLanguage:")).not.toBeInTheDocument();
    expect(screen.getByText(/Hello/)).toBeInTheDocument();
  });

  it("falls back to readable JSON for an unrecognized translation shape", () => {
    const malformed: unknown = { unexpected: "value" };
    render(
      <TranslationRenderer translation={malformed as ParsedTranslation} />,
    );
    expect(screen.getByText(/unexpected/)).toBeInTheDocument();
    expect(screen.getByText(/value/)).toBeInTheDocument();
  });

  it("renders dictionary entries without optional fields and respects an explicit source language", async () => {
    chromeMock.storage.sync.get.mockResolvedValue({ sourceLangCode: "en" });
    const minimalEntry: DictionaryEntry = {
      source_language_code: "en",
      translated_language_code: "vi",
      word: "term",
      meanings: [
        {
          pronunciation: "",
          part_of_speech: "noun",
          definition: "a defined expression",
          examples: [],
        },
      ],
    };

    const { rerender } = render(
      <TranslationRenderer translation={minimalEntry} />,
    );

    await waitFor(() =>
      expect(screen.getByText("languages:en")).toBeInTheDocument(),
    );
    expect(screen.getByText("a defined expression")).toBeInTheDocument();
    expect(screen.queryByText("VERB FORMS")).not.toBeInTheDocument();
    expect(screen.queryByText(/autoDetect/)).not.toBeInTheDocument();

    rerender(
      <TranslationRenderer translation={minimalEntry} isHistoryDetailView />,
    );
    expect(screen.queryByText("popup:sourceLanguage:")).not.toBeInTheDocument();
  });

  it("renders sentence translations without audio controls and supports collapsing text", async () => {
    const withoutAudio: SentenceTranslation = {
      ...sentenceTranslation,
      source_tts_language_code: undefined,
      translated_tts_language_code: undefined,
    };
    render(
      <TranslationRenderer translation={withoutAudio} isHistoryDetailView />,
    );

    expect(screen.queryByTitle("common:speak")).not.toBeInTheDocument();
    const collapsibleButtons = screen
      .getAllByRole("button")
      .filter((button) => button.className.includes("bg-blue-400"));
    expect(collapsibleButtons).toHaveLength(2);

    await userEvent.click(collapsibleButtons[0]);
    expect(
      collapsibleButtons[0].nextElementSibling?.firstElementChild,
    ).toHaveClass("line-clamp-1");
    await waitFor(() =>
      expect(chrome.storage.sync.get).toHaveBeenCalledWith("sourceLangCode"),
    );
  });
});
