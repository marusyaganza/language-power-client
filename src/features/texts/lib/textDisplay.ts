// How a text is named and described on screen.

/** As many characters as the server's `preview` has. */
export const PREVIEW_LENGTH = 60;

const UNTITLED = "Untitled text";

/**
 * The text's name in lists and headings: its title, or else the start of its body on one line, with "…"
 * when the body goes on. `preview` is the server's (the list) or the body's start (`previewOf`).
 */
export function textLabel(title: string | null, preview: string, length: number): string {
  if (title) return title;
  const oneLine = preview.replace(/\s+/g, " ").trim();
  if (oneLine === "") return UNTITLED;
  return length > PREVIEW_LENGTH ? `${oneLine}…` : oneLine;
}

/** The body's first characters, counted as the server counts them (code points). */
export function previewOf(body: string): string {
  return [...body].slice(0, PREVIEW_LENGTH).join("");
}

export function formatLength(length: number): string {
  return `${length.toLocaleString("en-US")} ${length === 1 ? "character" : "characters"}`;
}

/** A server timestamp as a date in the user's locale: "24 Dec 2026". */
export function formatTextDate(iso: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(iso));
}

/** The id in a text's URL, or null if it can't be one (the server would answer 422). */
export function parseTextId(param: string | undefined): number | null {
  if (param === undefined || !/^[1-9]\d{0,9}$/.test(param)) return null;
  const id = Number(param);
  return id <= 2 ** 31 - 1 ? id : null;
}
