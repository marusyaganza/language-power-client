// Pure helpers behind TextForm: initial values, validation and the request bodies built from it.
import type { Text, TextCreate, TextUpdate } from "../schemas";

// Mirrors the server's limits (texts/schemas.py), so a long paste is caught here instead of as a 422.
export const TEXT_LIMITS = { title: 200, body: 100_000 } as const;

export interface TextFormValues {
  title: string;
  language: string;
  body: string;
}

export type TextFormMode = "create" | "edit";

export function emptyTextForm(language: string): TextFormValues {
  return { title: "", language, body: "" };
}

export function textToFormValues(text: Text): TextFormValues {
  return { title: text.title ?? "", language: text.language, body: text.body };
}

/** Characters as the server counts them: code points, like Python's len(). */
export function characterCount(value: string): number {
  return [...value].length;
}

/** Mantine form validation rules. The body is checked as typed; the title after trimming, as the server does. */
export const textFormValidation = {
  title: (value: string) =>
    characterCount(value.trim()) > TEXT_LIMITS.title
      ? `At most ${TEXT_LIMITS.title.toLocaleString("en-US")} characters`
      : null,
  body: (value: string) => {
    if (value.trim() === "") return "Paste or type a text";
    if (characterCount(value) > TEXT_LIMITS.body) {
      return `At most ${TEXT_LIMITS.body.toLocaleString("en-US")} characters`;
    }
    return null;
  },
};

/** A blank title is no title. */
function titleOf(values: TextFormValues): string | null {
  return values.title.trim() || null;
}

export function toTextCreate(values: TextFormValues): TextCreate {
  return { title: titleOf(values), language: values.language, body: values.body };
}

/** Both fields, every time: an emptied title removes it. The language can't change. */
export function toTextUpdate(values: TextFormValues): TextUpdate {
  return { title: titleOf(values), body: values.body };
}
