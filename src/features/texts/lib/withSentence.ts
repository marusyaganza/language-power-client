import type { Word } from "@/features/words";

/** The API's limit on a word's examples (words/schemas.py MAX_EXAMPLES). */
const MAX_EXAMPLES = 50;

/**
 * `word` with `sentence` as its first example, before the dictionary's own, up to the API's 50. The
 * translation is left for the user to add. A dictionary example with the same text isn't repeated.
 */
export function withSentence(word: Word, sentence: string): Word {
  const others = word.examples.filter((example) => example.text.trim() !== sentence);
  return { ...word, examples: [{ text: sentence, translation: null }, ...others].slice(0, MAX_EXAMPLES) };
}
