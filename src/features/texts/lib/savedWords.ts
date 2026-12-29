// Which words of a text are already in the vocabulary: same spelling, ignoring case (texts-3 W2), and
// saved phrases as the same words in a row (W10).
import { wordsOf, type Token } from "./textTokens";

/** A word as it's compared: NFC (a typed "á" and a pasted "a" + accent are equal) and lower case. */
export function comparableWord(word: string): string {
  return word.normalize("NFC").toLowerCase();
}

/** The saved names as a text is matched against them. */
export interface SavedNames {
  /** Names of one word. */
  words: ReadonlySet<string>;
  /** Names of several words, as their words, by their first word. */
  phrases: ReadonlyMap<string, readonly (readonly string[])[]>;
}

/**
 * The saved names, ready to match a text's words. A name without spaces is one word, compared as it is
 * ("well-known"). A name with spaces is split into words like the text is, so its punctuation doesn't
 * count ("¡qué va!" is "qué" "va").
 */
export function savedNames(names: readonly string[]): SavedNames {
  const words = new Set<string>();
  const phrases = new Map<string, string[][]>();
  for (const name of names) {
    const trimmed = name.trim();
    const parts = /\s/.test(trimmed) ? wordsOf(trimmed).map(comparableWord) : [comparableWord(trimmed)];
    if (parts.length === 1) words.add(parts[0]);
    else if (parts.length > 1) phrases.set(parts[0], [...(phrases.get(parts[0]) ?? []), parts]);
  }
  return { words, phrases };
}

/**
 * The positions in `tokens` (one paragraph's) of the words to mark: saved words, and every word of a
 * saved phrase found there, word for word. Spaces, punctuation and line breaks between the words don't
 * count. A phrase over two paragraphs isn't found, as it can't be selected either.
 */
export function savedPositions(tokens: readonly Token[], saved: SavedNames): Set<number> {
  const positions: number[] = [];
  const words: string[] = [];
  tokens.forEach((token, i) => {
    if (token.kind !== "word") return;
    positions.push(i);
    words.push(comparableWord(token.text));
  });
  const marked = new Set<number>();
  words.forEach((word, w) => {
    if (saved.words.has(word)) marked.add(positions[w]);
    for (const phrase of saved.phrases.get(word) ?? []) {
      if (phrase.every((part, k) => words[w + k] === part)) {
        for (let k = 0; k < phrase.length; k++) marked.add(positions[w + k]);
      }
    }
  });
  return marked;
}
