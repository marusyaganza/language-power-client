// The word form opened from a text: filled by AI, or by hand when the AI can't.
import { emptyWordForm, type WordFormValues } from "@/features/words";
import type { WordFormFill } from "../schemas";

/**
 * The form's starting values for `selection` in `sentence`: the AI's, or without them (it failed, or this
 * deployment has none) the selection as the name and the sentence as the example, the rest to fill in. A
 * phrase starts as a "phrase"; for one word the part of speech is left to choose.
 */
export function wordFormValues(selection: string, sentence: string, fill: WordFormFill | null): WordFormValues {
  const isPhrase = /\s/.test(selection);
  return {
    ...emptyWordForm(),
    name: fill?.name ?? selection,
    fl: fill?.fl ?? (isPhrase ? "phrase" : null),
    defs: [fill?.definition ?? ""],
    // The AI's translation counts as the example's last one: translating it again asks for another.
    examples: [{ text: sentence, translation: fill?.translation ?? "", aiTranslation: fill?.translation ?? undefined }],
  };
}
