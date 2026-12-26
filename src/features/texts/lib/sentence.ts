// The sentence a clicked word came from, to save as the word's first example.

/** The API's limit on an example (words/schemas.py MAX_EXAMPLE_LENGTH), in characters (code points). */
export const MAX_EXAMPLE_LENGTH = 500;
const ELLIPSIS = "…";

/** Where a sentence ends: its punctuation, or a line break (a subtitle line is often half a sentence). */
const SENTENCE_END = /[.!?…\n]/;

/**
 * The sentence around the word at `start`–`end` of `body` (string indexes): from just after the previous
 * `.`, `!`, `?`, `…` or line break to the next one, including its punctuation, trimmed. One over 500
 * characters is cut at word boundaries around the word, with "…" where it was cut.
 */
export function sentenceAround(body: string, start: number, end: number): string {
  let from = start;
  while (from > 0 && !SENTENCE_END.test(body[from - 1])) from--;
  let to = end;
  while (to < body.length && !SENTENCE_END.test(body[to])) to++;
  // Keep the sentence's own punctuation ("?!", "..."), not the line break.
  while (to < body.length && /[.!?…]/.test(body[to])) to++;

  const raw = body.slice(from, to);
  const lead = raw.length - raw.trimStart().length;
  const sentence = raw.trim();
  return fitLength(sentence, start - from - lead, end - from - lead);
}

/** `sentence` if it's short enough, else a part of it around the word at `start`–`end`. */
function fitLength(sentence: string, start: number, end: number): string {
  const chars = [...sentence];
  if (chars.length <= MAX_EXAMPLE_LENGTH) return sentence;

  // Code-point positions of the word, and room for an ellipsis at each end.
  const wordStart = [...sentence.slice(0, start)].length;
  const wordEnd = wordStart + [...sentence.slice(start, end)].length;
  const room = MAX_EXAMPLE_LENGTH - 2;
  const before = Math.max(0, Math.floor((room - (wordEnd - wordStart)) / 2));
  let from = wordEnd <= room ? 0 : Math.max(0, wordStart - before);
  let to = Math.min(chars.length, from + room);
  if (to === chars.length) from = Math.max(0, to - room);

  // Cut at spaces, never inside the word: drop the partial words at the cut ends.
  if (from > 0) {
    const space = chars.indexOf(" ", from);
    if (space !== -1 && space < wordStart) from = space + 1;
  }
  if (to < chars.length) {
    const space = chars.lastIndexOf(" ", to);
    if (space >= wordEnd) to = space;
  }

  const part = chars.slice(from, to).join("").trim();
  return `${from > 0 ? ELLIPSIS : ""}${part}${to < chars.length ? ELLIPSIS : ""}`;
}
