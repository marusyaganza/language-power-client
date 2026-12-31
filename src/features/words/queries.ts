import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { isApiError } from "@/api/errors";
import {
  deleteWord,
  generateAudio,
  generateExample,
  translateExample,
  getExampleLimits,
  getAudioVoices,
  getImageSuggestions,
  getSearchLimits,
  getVocabulary,
  getWordNames,
  saveWord,
  searchImages,
  searchWords,
  updateWord,
} from "./api";
import type {
  ExampleLimits,
  ExampleRequest,
  TranslationRequest,
  ImageType,
  SearchLimits,
  VocabularyParams,
  WordCreate,
  WordSearchResponse,
  WordUpdate,
} from "./schemas";

export const wordKeys = {
  all: ["words"] as const,
  searches: () => [...wordKeys.all, "search"] as const,
  search: (query: string, language: string) => [...wordKeys.searches(), { query, language }] as const,
  searchLimits: () => [...wordKeys.all, "search-limits"] as const,
  exampleLimits: () => [...wordKeys.all, "example-limits"] as const,
  vocabularies: () => [...wordKeys.all, "vocabulary"] as const,
  vocabulary: (params: VocabularyParams) => [...wordKeys.vocabularies(), params] as const,
  // Under vocabularies(), so saving, editing or deleting a word refreshes the names too.
  names: (language: string) => [...wordKeys.vocabularies(), "names", language] as const,
};

export function useWordSearch(query: string, language: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: wordKeys.search(query, language),
    queryFn: async ({ signal }) => {
      try {
        const result = await searchWords(query, language, signal);
        queryClient.setQueryData<SearchLimits>(
          wordKeys.searchLimits(),
          (old) => old && { ...old, searches_left: { ...old.searches_left, [language]: result.searches_left } },
        );
        return result;
      } catch (error) {
        // Refused by a limit: refetch the counts (a cheap request that doesn't use up a search).
        if (isApiError(error) && error.status === 429) {
          queryClient.invalidateQueries({ queryKey: wordKeys.searchLimits() });
        }
        throw error;
      }
    },
    enabled: query !== "",
    // Every request uses up a search on the demo. The API gives it back when the dictionary fails (503),
    // but not when the response is lost on the way (network error, proxy timeout) or the API itself fails
    // (500), and a retry repeats a slow or failing dictionary call. So a failed search isn't retried on
    // its own: the page offers a button instead.
    retry: false,
    // For the same reason a result is kept for the whole visit and never refetched. Saves and deletes
    // update its `saved` flags in place.
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

/** Searches left per language, for every language at once. */
export function useSearchLimits() {
  return useQuery({
    queryKey: wordKeys.searchLimits(),
    queryFn: ({ signal }) => getSearchLimits(signal),
  });
}

export function useVocabulary(params: VocabularyParams) {
  return useQuery({
    queryKey: wordKeys.vocabulary(params),
    queryFn: ({ signal }) => getVocabulary(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** The names of the user's saved words in `language`, for marking them in a text. */
export function useWordNames(language: string) {
  return useQuery({
    queryKey: wordKeys.names(language),
    queryFn: ({ signal }) => getWordNames(language, signal),
  });
}

/** Saves a dictionary search result to the vocabulary. */
export function useSaveWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveWord,
    onSuccess: (savedWord, word) => {
      queryClient.setQueriesData<WordSearchResponse>({ queryKey: wordKeys.searches() }, (old) =>
        old && { ...old, words: old.words.map((w) => (w.uuid === word.uuid ? { ...w, saved: true } : w)) },
      );
      queryClient.invalidateQueries({ queryKey: wordKeys.vocabularies() });
      notifications.show({ message: `"${savedWord.name}" saved to vocabulary`, color: "green" });
    },
    onError: (error) => {
      notifications.show(
        // 409: already saved, or the demo's word cap; the server's message says which.
        isApiError(error) && error.status === 409
          ? { message: error.message, color: "yellow" }
          : { message: "Something went wrong saving this word", color: "red" },
      );
    },
  });
}

/** Saves a word the user wrote themselves. */
export function useCreateWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (word: WordCreate) => saveWord(word),
    onSuccess: (word) => {
      queryClient.invalidateQueries({ queryKey: wordKeys.vocabularies() });
      notifications.show({ message: `"${word.name}" added to vocabulary`, color: "green" });
    },
    onError: (error) => {
      notifications.show(
        isApiError(error) && error.status === 409
          ? { message: error.message, color: "yellow" }
          : { message: "Failed to save word", color: "red" },
      );
    },
  });
}

export function useEditWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ wordId, changes }: { wordId: number; changes: WordUpdate }) => updateWord(wordId, changes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: wordKeys.vocabularies() });
      notifications.show({ message: "Word updated", color: "green" });
    },
    onError: (error) => {
      // Saving generated audio or a picked image has its own answers: expired or gone (409), made for
      // another word or the feature off (422), or not fetched or stored (503); the server's message
      // says what to do.
      const explained = isApiError(error) && error.kind === "http" && [409, 422, 503].includes(error.status ?? 0);
      notifications.show({ message: explained ? error.message : "Failed to update word", color: "red" });
    },
  });
}

/** The voices each audio engine offers for `language`; only fetched where audio generation is on. */
export function useAudioVoices(language: string, enabled: boolean) {
  return useQuery({
    queryKey: [...wordKeys.all, "audio-voices", language] as const,
    queryFn: ({ signal }) => getAudioVoices(language, signal),
    enabled,
    staleTime: Infinity, // the server's voice list doesn't change at runtime
  });
}

/** Generates audio for a word's name; the result is only kept if the word is saved with its token. */
export function useGenerateAudio() {
  return useMutation({
    mutationFn: generateAudio,
    onError: (error) => {
      notifications.show({
        message: isApiError(error) && error.kind === "http" ? error.message : "Couldn't generate the audio",
        color: "red",
      });
    },
  });
}

export function useDeleteWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: number; uuid?: string | null }) => deleteWord(id),
    onSuccess: (_, { uuid }) => {
      // Search results aren't refetched (see useWordSearch), so unmark the word there.
      if (uuid) {
        queryClient.setQueriesData<WordSearchResponse>({ queryKey: wordKeys.searches() }, (old) =>
          old && { ...old, words: old.words.map((w) => (w.uuid === uuid ? { ...w, saved: false } : w)) },
        );
      }
      // Deletes only happen from the vocabulary list; refetch every page/filter combination.
      queryClient.invalidateQueries({ queryKey: wordKeys.vocabularies() });
      notifications.show({ message: "Word deleted", color: "green" });
    },
    onError: (error) => {
      notifications.show({
        message: isApiError(error) && error.status === 404 ? "Word already deleted" : "Failed to delete word",
        color: "red",
      });
    },
  });
}

/** The query the image picker starts with for a saved word. */
export function useImageSuggestions(wordId: number, enabled: boolean) {
  return useQuery({
    queryKey: [...wordKeys.all, "image-suggestions", wordId] as const,
    queryFn: ({ signal }) => getImageSuggestions(wordId, signal),
    enabled,
  });
}

/** Image search results, a page of 12 at a time ("More" fetches the next). Off for an empty query. */
export function useImageSearch(query: string, type: ImageType, enabled: boolean) {
  const trimmed = query.trim();
  return useInfiniteQuery({
    queryKey: ["images", "search", trimmed.toLowerCase(), type] as const,
    queryFn: ({ pageParam, signal }) => searchImages(trimmed, pageParam, type, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.has_more ? last.page + 1 : undefined),
    enabled: enabled && trimmed !== "",
    // The server keeps each page for 24 hours; within a session the results don't change.
    staleTime: Infinity,
    retry: false, // a failed search shows its message and a Retry button instead
  });
}

/** AI examples left per language; only fetched where they're limited (the demo). */
export function useExampleLimits(enabled: boolean) {
  return useQuery({
    queryKey: wordKeys.exampleLimits(),
    queryFn: ({ signal }) => getExampleLimits(signal),
    enabled,
  });
}

/**
 * Asks AI for an example sentence. A mutation, so it never runs again on its own: each one uses up an
 * example on the demo. `defIndex` is only for the form, to show which definition is loading.
 */
export function useGenerateExample() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ request }: { request: ExampleRequest; defIndex: number }) => generateExample(request),
    onSuccess: (example, { request }) => {
      queryClient.setQueryData<ExampleLimits>(
        wordKeys.exampleLimits(),
        (old) => old && { ...old, examples_left: { ...old.examples_left, [request.language]: example.examples_left } },
      );
    },
    onError: (error) => {
      // Refused by a limit: refetch the counts (a cheap request that uses up nothing).
      const limited = isApiError(error) && error.status === 429;
      if (limited) queryClient.invalidateQueries({ queryKey: wordKeys.exampleLimits() });
      // The server's messages say what happened: a limit (429), no usable example (422), the AI busy or down.
      notifications.show({
        message: isApiError(error) && error.kind === "http" ? error.message : "Couldn't generate an example",
        color: limited ? "yellow" : "red",
      });
    },
  });
}

/**
 * Asks AI for an example's English translation. A mutation, like an example: each click asks again, and
 * the form sends the last answer so the next one differs. `index` is the example's row, for the form.
 */
export function useTranslateExample() {
  return useMutation({
    mutationFn: ({ request }: { request: TranslationRequest; index: number }) => translateExample(request),
  });
}
