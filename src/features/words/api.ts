import { z } from "zod";
import { apiFetch } from "@/api/http";
import {
  engineVoicesSchema,
  exampleLimitsSchema,
  generatedAudioSchema,
  generatedExampleSchema,
  translationSchema,
  imageSearchSchema,
  imageSuggestionsSchema,
  searchLimitsSchema,
  vocabularyPageSchema,
  wordSchema,
  wordSearchResponseSchema,
  type AudioGenerateRequest,
  type ExampleRequest,
  type TranslationRequest,
  type ImageType,
  type VocabularyParams,
  type WordCreate,
  type WordUpdate,
} from "./schemas";

/** A POST: each search can use up one of the account's searches, so the backend doesn't accept a GET. */
export function searchWords(query: string, language: string, signal?: AbortSignal) {
  return apiFetch("/words/search", {
    method: "POST",
    body: { query, language },
    schema: wordSearchResponseSchema,
    signal,
  });
}

export function getSearchLimits(signal?: AbortSignal) {
  return apiFetch("/words/search-limits", { schema: searchLimitsSchema, signal });
}

export function getVocabulary(params: VocabularyParams, signal?: AbortSignal) {
  return apiFetch("/words/vocabulary", {
    // An empty search means "no filter"; leave it out of the URL.
    query: { ...params, query: params.query || undefined },
    schema: vocabularyPageSchema,
    signal,
  });
}

/** The names of the user's saved words in `language`, each once. */
export function getWordNames(language: string, signal?: AbortSignal) {
  return apiFetch("/words/names", { query: { language }, schema: z.array(z.string()), signal });
}

export function saveWord(word: WordCreate) {
  return apiFetch("/words/save", { method: "POST", body: word, schema: wordSchema });
}

export function updateWord(wordId: number, changes: WordUpdate) {
  return apiFetch(`/words/${wordId}`, { method: "PATCH", body: changes, schema: wordSchema });
}

export function deleteWord(wordId: number) {
  return apiFetch(`/words/${wordId}`, { method: "DELETE", schema: null });
}

/** Generates audio for a word's name. Nothing is stored until the word is saved with the returned token. */
export function generateAudio(request: AudioGenerateRequest) {
  return apiFetch("/audio/generate", { method: "POST", body: request, schema: generatedAudioSchema });
}

export function getAudioVoices(language: string, signal?: AbortSignal) {
  return apiFetch("/audio/voices", { query: { language }, schema: z.array(engineVoicesSchema), signal });
}

/** One page of images for an English query; the server caches each page for 24 hours. */
export function searchImages(query: string, page: number, type: ImageType, signal?: AbortSignal) {
  return apiFetch("/images/search", { query: { q: query, page, type }, schema: imageSearchSchema, signal });
}

/** What the image picker starts with for a saved word: its English meaning as the query. */
export function getImageSuggestions(wordId: number, signal?: AbortSignal) {
  return apiFetch("/images/suggestions", { query: { word_id: wordId }, schema: imageSuggestionsSchema, signal });
}

/** One AI example sentence for a sense of a word. Each one uses up an example where they're limited. */
export function generateExample(request: ExampleRequest) {
  return apiFetch("/examples/generate", { method: "POST", body: request, schema: generatedExampleSchema });
}

/** An example's English translation by AI (private deployments only). Nothing is saved. */
export function translateExample(request: TranslationRequest) {
  return apiFetch("/examples/translate", { method: "POST", body: request, schema: translationSchema });
}

export function getExampleLimits(signal?: AbortSignal) {
  return apiFetch("/examples/limits", { schema: exampleLimitsSchema, signal });
}
