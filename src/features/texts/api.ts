import { z } from "zod";
import { apiFetch } from "@/api/http";
import {
  textSchema,
  textSummarySchema,
  wordFormSchema,
  type TextCreate,
  type TextUpdate,
  type WordFormRequest,
} from "./schemas";

/** The user's texts in a language, newest first, without their bodies. */
export function listTexts(language: string, signal?: AbortSignal) {
  return apiFetch("/texts", { query: { language }, schema: z.array(textSummarySchema), signal });
}

export function getText(textId: number, signal?: AbortSignal) {
  return apiFetch(`/texts/${textId}`, { schema: textSchema, signal });
}

export function createText(text: TextCreate) {
  return apiFetch("/texts", { method: "POST", body: text, schema: textSchema });
}

export function updateText(textId: number, changes: TextUpdate) {
  return apiFetch(`/texts/${textId}`, { method: "PATCH", body: changes, schema: textSchema });
}

export function deleteText(textId: number) {
  return apiFetch(`/texts/${textId}`, { method: "DELETE", schema: null });
}

/** A word form's values for a phrase or word selected in a text, filled by AI; nothing is saved. */
export function fillWordForm(request: WordFormRequest, signal?: AbortSignal) {
  return apiFetch("/texts/word-form", { method: "POST", body: request, schema: wordFormSchema, signal });
}
