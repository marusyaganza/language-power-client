// Pure helpers behind the "translate this example with AI" button on the word form.
import type { TranslationRequest } from "../schemas";
import type { ExampleDraft, WordFormValues } from "./wordForm";

/**
 * Whether the example at `index` gets the button: it has a text to translate and no translation yet (a click
 * never overwrites one; clearing the field brings the button back), and the word has a name to send.
 */
export function canTranslateExample(values: WordFormValues, index: number): boolean {
  const example = values.examples[index];
  return example !== undefined && example.text.trim() !== "" && example.translation.trim() === "" && values.name.trim() !== "";
}

/** The request for the example at `index`: the word as the form has it, and the last AI translation to differ from. */
export function translationRequest(values: WordFormValues, language: string, index: number): TranslationRequest {
  const example = values.examples[index];
  return {
    name: values.name.trim(),
    language,
    fl: values.fl ?? "",
    definitions: values.defs.map((d) => d.trim()).filter(Boolean),
    text: example.text.trim(),
    rejected: example.aiTranslation?.trim() || null,
  };
}

/**
 * The examples with `translation` in the row it was asked for. The rows may have changed while it was on its
 * way: it goes to the row at `index` if that still has the text and no translation, else to the first such
 * row (one above was removed), else nowhere.
 */
export function withTranslation(examples: ExampleDraft[], index: number, text: string, translation: string): ExampleDraft[] {
  const fits = (example: ExampleDraft | undefined) =>
    example !== undefined && example.text.trim() === text && example.translation.trim() === "";
  const row = fits(examples[index]) ? index : examples.findIndex(fits);
  if (row === -1) return examples;
  return examples.with(row, { ...examples[row], translation, aiTranslation: translation });
}
