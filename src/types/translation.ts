import { z } from "zod";
import { AppException } from "./error";

export interface TranslationResult {
  text: string; // the word or sentence to be translated
  translation?: ParsedTranslation; // the parsed translation to specific data structure to display on UI
  loading: boolean; // while the AI is generating the translation, this is true, else false
  error?: AppException; // appear when can't call to the API service, parse fail,...
}

// ==================== Zod Schemas (Source of Truth) ====================

export const PronunciationDetailSchema = z.object({
  ipa: z.array(z.string()),
  tts_code: z.string(),
});

export const PronunciationVariantsSchema = z.record(
  z.string(),
  PronunciationDetailSchema,
);

export const ExampleSentenceSchema = z.object({
  text: z.string(),
  pronunciation: z.string().nullish(), // For non-Latin languages like Chinese (pinyin), Japanese (romaji)
  translation: z.string().nullish(), // Optional for same-language translations
});

export const SynonymGroupSchema = z.object({
  label: z.string(),
  items: z.array(z.string()),
});

export const IdiomEntrySchema = z.object({
  idiom: z.string(),
  meaning: z.string(),
  examples: z.array(ExampleSentenceSchema),
});

export const IdiomGroupSchema = z.object({
  label: z.string(),
  items: z.array(IdiomEntrySchema),
});

export const PhrasalVerbEntrySchema = z.object({
  phrasal_verb: z.string(),
  meaning: z.string(),
  examples: z.array(ExampleSentenceSchema),
});

export const PhrasalVerbGroupSchema = z.object({
  label: z.string(),
  items: z.array(PhrasalVerbEntrySchema),
});

export const MeaningEntrySchema = z.object({
  pronunciation: z.union([z.string(), PronunciationVariantsSchema]),
  part_of_speech: z.string(),
  definition: z.string(),
  note: z.string().nullish(), // For morphological transformations explanation (e.g., "số nhiều của **shelf**")
  synonyms: SynonymGroupSchema.nullish(),
  idioms: IdiomGroupSchema.nullish(),
  phrasal_verbs: PhrasalVerbGroupSchema.nullish(),
  examples: z.array(ExampleSentenceSchema),
});

export const BaseTranslationSchema = z.object({
  source_language_code: z.string(), // ISO 639-1
  translated_language_code: z.string(), // ISO 639-1
  source_language_main_country_code: z.string().nullish(), // ISO 3166-1 alpha-2
  translated_language_main_country_code: z.string().nullish(), // ISO 3166-1 alpha-2
  source_tts_language_code: z.string().nullish(), // IETF BCP 47
  translated_tts_language_code: z.string().nullish(), // IETF BCP 47
});

export const VerbFormSchema = z.object({
  label: z.string(), // Category name in the translated language (e.g., "Thì quá khứ đơn", "Past tense")
  form: z.string(), // The actual verb form (e.g., "ran", "running")
});

export const DictionaryEntrySchema = BaseTranslationSchema.extend({
  word: z.string(), // the word to be translated in its normalized form
  verb_forms: z.array(VerbFormSchema).nullish(),
  meanings: z.array(MeaningEntrySchema).min(1),
});

export const SentenceTranslationSchema = BaseTranslationSchema.extend({
  text: z.string().nullish(), // injected post-parse by the hook, not from the API
  translation: z.string(),
});

// `text` is injected by processTranslation after the API response is parsed.
// Keep it out of the provider schema so Gemini does not spend output tokens
// repeating the original input.
export const SentenceTranslationResponseSchema = BaseTranslationSchema.extend({
  translation: z.string(),
});

export const TranslationResponseSchema = z.union([
  DictionaryEntrySchema,
  SentenceTranslationResponseSchema,
]);

const translationResponseJsonSchema = z.toJSONSchema(TranslationResponseSchema);
delete translationResponseJsonSchema.$schema;

export const TranslationResponseJsonSchema = translationResponseJsonSchema;

// ==================== Inferred Types ====================

export type PronunciationDetail = z.infer<typeof PronunciationDetailSchema>;
export type PronunciationVariants = z.infer<typeof PronunciationVariantsSchema>;
export type ExampleSentence = z.infer<typeof ExampleSentenceSchema>;
export type SynonymGroup = z.infer<typeof SynonymGroupSchema>;
export type IdiomEntry = z.infer<typeof IdiomEntrySchema>;
export type IdiomGroup = z.infer<typeof IdiomGroupSchema>;
export type PhrasalVerbEntry = z.infer<typeof PhrasalVerbEntrySchema>;
export type PhrasalVerbGroup = z.infer<typeof PhrasalVerbGroupSchema>;
export type MeaningEntry = z.infer<typeof MeaningEntrySchema>;
export type VerbForm = z.infer<typeof VerbFormSchema>;
export type DictionaryEntry = z.infer<typeof DictionaryEntrySchema>;
export type SentenceTranslation = z.infer<typeof SentenceTranslationSchema>;

export type ParsedTranslation = DictionaryEntry | SentenceTranslation;
