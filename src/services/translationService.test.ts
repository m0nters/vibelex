import { vi, describe, it, expect, beforeEach } from "vitest";
import { chromeMock } from "@/test/chromeMock";
import { TranslationResponseJsonSchema } from "@/types";
import { translateWithGemini } from "./translationService";

const { generateContent, GoogleGenAI } = vi.hoisted(() => {
  const generateContent = vi.fn();

  return {
    generateContent,
    GoogleGenAI: vi.fn(function GoogleGenAIMock() {
      return {
        models: { generateContent },
      };
    }),
  };
});

vi.mock("@google/genai", () => ({
  GoogleGenAI,
  HarmBlockThreshold: { OFF: "OFF" },
  HarmCategory: {
    HARM_CATEGORY_DANGEROUS_CONTENT: "HARM_CATEGORY_DANGEROUS_CONTENT",
    HARM_CATEGORY_HARASSMENT: "HARM_CATEGORY_HARASSMENT",
    HARM_CATEGORY_HATE_SPEECH: "HARM_CATEGORY_HATE_SPEECH",
    HARM_CATEGORY_SEXUALLY_EXPLICIT: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
  },
}));

describe("translateWithGemini", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    chromeMock.storage.sync.get.mockResolvedValue({
      geminiApiKey: "test-api-key",
    });
  });

  it("calls the official SDK with the prompt and request configuration", async () => {
    const responseText = '{"translation":"Xin chào"}';
    const signal = new AbortController().signal;
    generateContent.mockResolvedValue({ text: responseText });

    await expect(
      translateWithGemini("Hello", "vi", "en", signal),
    ).resolves.toBe(responseText);

    expect(GoogleGenAI).toHaveBeenCalledWith({ apiKey: "test-api-key" });
    expect(generateContent).toHaveBeenCalledWith({
      model: "gemini-3.8-flash",
      contents: expect.stringContaining("<user_input>\nHello\n</user_input>"),
      config: {
        abortSignal: signal,
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "OFF",
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH",
            threshold: "OFF",
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "OFF",
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "OFF",
          },
        ],
        responseMimeType: "application/json",
        responseJsonSchema: TranslationResponseJsonSchema,
        tools: [{ googleSearch: {} }],
      },
    });
  });

  it("throws when the SDK has no text response", async () => {
    generateContent.mockResolvedValue({ text: undefined });

    await expect(translateWithGemini("Hello", "vi", "en")).rejects.toThrow(
      "Gemini returned an empty translation response",
    );
  });

  it("propagates SDK errors to the caller", async () => {
    const error = new Error("Gemini request failed");
    generateContent.mockRejectedValue(error);

    await expect(translateWithGemini("Hello", "vi", "en")).rejects.toBe(error);
  });
});
