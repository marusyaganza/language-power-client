// Pure helpers behind the "write an example with AI" button on the word form.
import type { ExampleRequest, GeneratedExample } from "../schemas";
import { WORD_LIMITS, type ExampleDraft, type WordFormValues } from "./wordForm";

const isEmptyRow = (example: ExampleDraft) => example.text.trim() === "" && example.translation.trim() === "";

/** The request for the definition at `defIndex`; the form's examples go along so the new one differs. */
export function exampleRequest(
  values: WordFormValues,
  language: string,
  stems: string[],
  defIndex: number,
): ExampleRequest {
  return {
    name: values.name.trim(),
    language,
    fl: values.fl ?? "",
    definition: (values.defs[defIndex] ?? "").trim(),
    stems,
    existing_examples: values.examples.map((e) => e.text.trim()).filter(Boolean),
  };
}

/** Whether the button for `defIndex` can ask: the word and that definition are written, and there's room for one more. */
export function canGenerateExample(values: WordFormValues, defIndex: number): boolean {
  const room = values.examples.length < WORD_LIMITS.examples || values.examples.some(isEmptyRow);
  return values.name.trim() !== "" && (values.defs[defIndex] ?? "").trim() !== "" && room;
}

/** The examples with the generated one in the last row if that row is empty, else in a new row. */
export function withGeneratedExample(examples: ExampleDraft[], generated: GeneratedExample): ExampleDraft[] {
  const row = { text: generated.text, translation: generated.translation ?? "" };
  const last = examples.at(-1);
  if (last && isEmptyRow(last)) return [...examples.slice(0, -1), row];
  if (examples.length >= WORD_LIMITS.examples) return examples;
  return [...examples, row];
}

/** The counter's text, or null when AI examples in this language aren't limited. */
export function exampleLimitText(left: number | null | undefined, limit: number | null, languageLabel: string) {
  if (left == null || limit === null) return null;
  if (left === 0) return `No ${languageLabel} AI examples left in this demo. You can still write your own.`;
  return `${left} of ${limit} ${languageLabel} AI ${limit === 1 ? "example" : "examples"} left`;
}
