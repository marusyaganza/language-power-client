import { z } from "zod";

// TextOut
export const textSchema = z.object({
  id: z.number(),
  /** Optional; without one the app shows the start of the body. */
  title: z.string().nullable(),
  language: z.string(),
  /** As pasted: line breaks kept. */
  body: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Text = z.infer<typeof textSchema>;

// TextSummary: a text in the list, without its body.
export const textSummarySchema = z.object({
  id: z.number(),
  title: z.string().nullable(),
  /** The body's first 60 characters. */
  preview: z.string(),
  language: z.string(),
  /** The body's length in characters. */
  length: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type TextSummary = z.infer<typeof textSummarySchema>;

// TextCreate
export interface TextCreate {
  title: string | null;
  language: string;
  body: string;
}

// TextUpdate: fields left out are unchanged; a null title removes it.
export interface TextUpdate {
  title?: string | null;
  body?: string;
}

// WordFormRequest (POST /texts/word-form): a word or phrase selected in a text, and its sentence.
export interface WordFormRequest {
  language: string;
  /** At most 100 characters, and part of `sentence`. */
  selection: string;
  sentence: string;
  /** The AI's last definition, which the user says is wrong: asks for another meaning. */
  rejected_definition: string | null;
}

// WordFormOut: the word form's values, filled by AI, to check before saving. Nothing is saved.
export const wordFormSchema = z.object({
  /** The dictionary form ("estar hecho polvo" for "estaba hecho polvo"). */
  name: z.string(),
  /** One of the form's part-of-speech choices for the language. */
  fl: z.string(),
  /** English: the meaning in this sentence. */
  definition: z.string(),
  /** The sentence in English; null for English, or when the AI's wasn't usable. */
  translation: z.string().nullable(),
});
export type WordFormFill = z.infer<typeof wordFormSchema>;
