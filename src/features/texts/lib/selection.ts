// A phrase selected in a text: with the mouse or a finger (the browser's selection) or the keyboard
// (Shift+Arrow), always whole words, within one paragraph, short enough to be a word's name.
import type { Paragraph, WordToken } from "./textTokens";

/** The most words a phrase may have: enough for an idiom or a proverb, not a whole sentence. */
export const MAX_PHRASE_WORDS = 10;
/** The API's limit on a word's name (words/schemas.py MAX_NAME_LENGTH), in characters (code points). */
export const MAX_PHRASE_LENGTH = 100;

/** A word of the text, with the paragraph it's in. Index in the array = the word's `index`. */
export interface IndexedWord {
  word: WordToken;
  paragraph: number;
}

export interface Phrase {
  /** As in the text, with its spaces and line breaks collapsed to single spaces. */
  text: string;
  /** Its position in the body (string indexes), from its first word's start to its last word's end. */
  start: number;
  end: number;
  /** The word indexes it covers. */
  first: number;
  last: number;
}

/** What the bottom bar shows: a phrase to save, or why the selection can't be one. */
export type PhraseSelection = { phrase: Phrase } | { error: string };

/** Every word of the text in order, so a word's index finds it. */
export function indexWords(paragraphs: Paragraph[]): IndexedWord[] {
  return paragraphs.flatMap((paragraph, number) =>
    paragraph.tokens.flatMap((token) => (token.kind === "word" ? [{ word: token, paragraph: number }] : [])),
  );
}

/**
 * The phrase from word `a` to word `b` (either order), or why it can't be one. Null for a single word: a
 * word is clicked, not selected, and the bar would only get in the way of copying it.
 */
export function phraseBetween(body: string, words: IndexedWord[], a: number, b: number): PhraseSelection | null {
  const first = Math.min(a, b);
  const last = Math.max(a, b);
  if (first === last || first < 0 || last >= words.length) return null;
  if (words[first].paragraph !== words[last].paragraph) return { error: "Select words within one paragraph" };
  if (last - first + 1 > MAX_PHRASE_WORDS) return { error: `Select at most ${MAX_PHRASE_WORDS} words` };
  const start = words[first].word.start;
  const end = words[last].word.start + words[last].word.text.length;
  const text = body.slice(start, end).split(/\s+/).join(" ");
  if ([...text].length > MAX_PHRASE_LENGTH) return { error: `Select at most ${MAX_PHRASE_LENGTH} characters` };
  return { phrase: { text, start, end, first, last } };
}

/**
 * The first of `count` positions where `test` holds, for a `test` that's false and then true; `count` if
 * it never holds. Finds the first and last selected words among thousands without checking each.
 */
export function firstWhere(count: number, test: (index: number) => boolean): number {
  let low = 0;
  let high = count;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (test(middle)) high = middle;
    else low = middle + 1;
  }
  return low;
}
