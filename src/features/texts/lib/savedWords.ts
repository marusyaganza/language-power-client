// Which words of a text are already in the vocabulary: same spelling, ignoring case (texts-3 W2).

/** A word as it's compared: NFC (a typed "á" and a pasted "a" + accent are equal) and lower case. */
export function comparableWord(word: string): string {
  return word.normalize("NFC").toLowerCase();
}

/**
 * The saved names a word of the text can match. A text's words are matched one at a time, so names with
 * a space ("a la larga") are left out.
 */
export function savedWordSet(names: readonly string[]): ReadonlySet<string> {
  return new Set(names.filter((name) => !/\s/.test(name.trim())).map((name) => comparableWord(name.trim())));
}
