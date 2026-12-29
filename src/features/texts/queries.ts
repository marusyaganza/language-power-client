import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { isApiError } from "@/api/errors";
import { createText, deleteText, fillWordForm, getText, listTexts, updateText } from "./api";
import type { Text, TextUpdate, WordFormRequest } from "./schemas";

export const textKeys = {
  all: ["texts"] as const,
  lists: () => [...textKeys.all, "list"] as const,
  list: (language: string) => [...textKeys.lists(), { language }] as const,
  details: () => [...textKeys.all, "detail"] as const,
  detail: (textId: number) => [...textKeys.details(), textId] as const,
  wordForm: (request: WordFormRequest) => [...textKeys.all, "word-form", request] as const,
};

export function useTexts(language: string) {
  return useQuery({
    queryKey: textKeys.list(language),
    queryFn: ({ signal }) => listTexts(language, signal),
  });
}

export function useText(textId: number) {
  return useQuery({
    queryKey: textKeys.detail(textId),
    queryFn: ({ signal }) => getText(textId, signal),
  });
}

/**
 * The AI's values for a word form, asked for once per selection and sentence: opening the same phrase again
 * reuses the answer, since each one uses up some of the day's free AI allowance. A failure isn't retried: the
 * form opens to be filled in by hand.
 */
export function useWordFormFill(request: WordFormRequest, enabled: boolean) {
  return useQuery({
    queryKey: textKeys.wordForm(request),
    queryFn: ({ signal }) => fillWordForm(request, signal),
    enabled,
    staleTime: Infinity,
    retry: false,
  });
}

export function useCreateText() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createText,
    onSuccess: (text) => {
      queryClient.setQueryData<Text>(textKeys.detail(text.id), text);
      queryClient.invalidateQueries({ queryKey: textKeys.lists() });
      notifications.show({ message: "Text saved", color: "green" });
    },
    onError: () => {
      notifications.show({ message: "Failed to save the text", color: "red" });
    },
  });
}

export function useEditText() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ textId, changes }: { textId: number; changes: TextUpdate }) => updateText(textId, changes),
    onSuccess: (text) => {
      queryClient.setQueryData<Text>(textKeys.detail(text.id), text);
      queryClient.invalidateQueries({ queryKey: textKeys.lists() });
      notifications.show({ message: "Text updated", color: "green" });
    },
    onError: (error) => {
      notifications.show({
        message: isApiError(error) && error.status === 404 ? "This text was deleted" : "Failed to update the text",
        color: "red",
      });
    },
  });
}

/** Not optimistic: the text leaves the list only once the server has deleted it. */
export function useDeleteText() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ textId }: { textId: number }) => deleteText(textId),
    onSuccess: (_, { textId }) => {
      queryClient.removeQueries({ queryKey: textKeys.detail(textId) });
      queryClient.invalidateQueries({ queryKey: textKeys.lists() });
      notifications.show({ message: "Text deleted", color: "green" });
    },
    onError: (error, { textId }) => {
      const gone = isApiError(error) && error.status === 404;
      // Already deleted (in another tab): the list is out of date either way.
      if (gone) {
        queryClient.removeQueries({ queryKey: textKeys.detail(textId) });
        queryClient.invalidateQueries({ queryKey: textKeys.lists() });
      }
      notifications.show({ message: gone ? "Text already deleted" : "Failed to delete the text", color: "red" });
    },
  });
}
