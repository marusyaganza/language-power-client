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
