// Splitting a text into clickable words, done once when it's shown; the stored text is the original.

export interface WordToken {
  kind: "word";
  text: string;
  /** Position in the body, in UTF-16 units (string indexes), and the word's number in the text. */
  start: number;
  index: number;
}

export interface OtherToken {
  kind: "other";
  /** Spaces, punctuation, numbers, line breaks: shown as they are, not clickable. */
  text: string;
}

export type Token = WordToken | OtherToken;

/** A part of the text between blank lines, kept with the line breaks that end it. */
export interface Paragraph {
  key: number;
  tokens: Token[];
}

/**
 * A word: letters, with an apostrophe or hyphen allowed between letters (don't, well-known). Letters are
 * any script's (`\p{L}`), so ñ, á and Hangul count, with combining accents (`\p{M}`). A Korean 어절 such
 * as 책을 is one word, particle included: the user trims the particle in the search box.
 */
const WORD = /[\p{L}\p{M}]+(?:['’\-‐][\p{L}\p{M}]+)*/gu;

/** The words of `text`, as the text's words are split. */
export function wordsOf(text: string): string[] {
  return [...text.matchAll(WORD)].map((match) => match[0]);
}

/** One or more blank lines, which end a paragraph. */
const PARAGRAPH_END = /\n[^\S\n]*\n\s*/g;

function tokenize(text: string, offset: number, firstIndex: number): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  let index = firstIndex;
  for (const match of text.matchAll(WORD)) {
    if (match.index > last) tokens.push({ kind: "other", text: text.slice(last, match.index) });
    tokens.push({ kind: "word", text: match[0], start: offset + match.index, index: index++ });
    last = match.index + match[0].length;
  }
  if (last < text.length) tokens.push({ kind: "other", text: text.slice(last) });
  return tokens;
}

/** The body as paragraphs of tokens. Joined back together, the tokens' texts are exactly the body. */
export function splitText(body: string): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  let start = 0;
  let wordCount = 0;
  const ends = [...body.matchAll(PARAGRAPH_END)].map((m) => m.index + m[0].length);
  for (const end of [...ends, body.length]) {
    if (end <= start) continue;
    const tokens = tokenize(body.slice(start, end), start, wordCount);
    wordCount += tokens.filter((t) => t.kind === "word").length;
    paragraphs.push({ key: start, tokens });
    start = end;
  }
  return paragraphs;
}
