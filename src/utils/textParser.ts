import {
  DictionaryEntry,
  ParsedTranslation,
  PronunciationVariants,
  SentenceTranslation,
} from "@/types";
import Markdown from "markdown-to-jsx";
import { createElement } from "react";

/**
 * Renders text with support format using markdown-to-jsx
 */
export const renderMarkdownText = (text: string) => {
  return createElement(Markdown, {
    options: {
      overrides: {
        code: {
          component: "code",
          props: {
            className:
              "bg-gray-100 text-gray-800 px-1 py-0.5 rounded text-sm font-mono",
          },
        },
        a: {
          component: "a",
          props: {
            className:
              "font-semibold text-indigo-600 underline decoration-indigo-300 decoration-2 underline-offset-2 transition-colors hover:text-indigo-700 hover:decoration-indigo-400",
            target: "_blank",
            rel: "noopener noreferrer",
          },
        },
      },
    },
    children: text,
  });
};

/**
 * Checks if a translation CAN BE a dictionary entry (narrow check, fast,
 * theoretically can return false positives in edge cases, but very reliable for
 * normal use), use for frequent checking tasks like conditional rendering,
 * search history, filters, etc.
 */
export const isDictionaryEntry = (
  translation: ParsedTranslation,
): translation is DictionaryEntry => {
  return "word" in translation;
};

/**
 * Checks if a translation CAN BE a sentence/phrase
 */
export const isSentenceTranslation = (
  translation: ParsedTranslation,
): translation is SentenceTranslation => {
  return "translation" in translation;
};

/**
 * Checks if pronunciation has variants (UK/US)
 */
export const hasPronunciationVariants = (
  pronunciation: string | PronunciationVariants,
): pronunciation is PronunciationVariants => {
  return typeof pronunciation === "object" && pronunciation !== null;
};

/**
 * Parses the JSON translation content from the API
 */
export const parseTranslationJSON = (content: string): ParsedTranslation => {
  try {
    return JSON.parse(content) as ParsedTranslation;
  } catch (error) {
    console.error("Failed to parse JSON translation:", error);
    throw new Error("Failed to parse JSON translation");
  }
};
