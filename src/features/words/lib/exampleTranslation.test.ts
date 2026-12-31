import { describe, expect, it } from "vitest";
import { canTranslateExample, translationRequest, withTranslation } from "./exampleTranslation";
import { emptyWordForm, type ExampleDraft, type WordFormValues } from "./wordForm";

const values = (fields: Partial<WordFormValues>): WordFormValues => ({
  ...emptyWordForm(),
  name: "banco",
  defs: ["bank", "bench"],
  ...fields,
});
const bench = { text: "Nos sentamos en un banco.", translation: "" };

describe("canTranslateExample", () => {
  it("offers it for an example with a text and no translation", () => {
    expect(canTranslateExample(values({ examples: [bench] }), 0)).toBe(true);
  });

  it("never for one with a translation, so a click can't overwrite it", () => {
    expect(canTranslateExample(values({ examples: [{ ...bench, translation: "We sat on a bench." }] }), 0)).toBe(false);
    // Spaces only count as empty: the field looks empty.
    expect(canTranslateExample(values({ examples: [{ ...bench, translation: "  " }] }), 0)).toBe(true);
  });

  it("not without a text, or without the word's name", () => {
    expect(canTranslateExample(values({ examples: [{ text: " ", translation: "" }] }), 0)).toBe(false);
    expect(canTranslateExample(values({ name: " ", examples: [bench] }), 0)).toBe(false);
    expect(canTranslateExample(values({ examples: [bench] }), 1)).toBe(false);
  });
});

describe("translationRequest", () => {
  it("sends the word with all its written definitions, and the example trimmed", () => {
    const form = values({
      name: " banco ",
      fl: "masculine noun",
      defs: [" bank ", "", "bench"],
      examples: [{ text: " Nos sentamos en un banco. ", translation: "" }],
    });
    expect(translationRequest(form, "es", 0)).toEqual({
      name: "banco",
      language: "es",
      fl: "masculine noun",
      definitions: ["bank", "bench"],
      text: "Nos sentamos en un banco.",
      rejected: null,
    });
  });

  it("sends the example's last AI translation, to get another", () => {
    const form = values({ fl: null, examples: [{ ...bench, aiTranslation: "We sat on a bank." }] });
    expect(translationRequest(form, "es", 0)).toMatchObject({ fl: "", rejected: "We sat on a bank." });
  });
});

describe("withTranslation", () => {
  const other: ExampleDraft = { text: "Voy al banco.", translation: "" };

  it("fills the row it was asked for, and remembers it as the last AI translation", () => {
    expect(withTranslation([other, bench], 1, bench.text, "We sat on a bench.")).toEqual([
      other,
      { ...bench, translation: "We sat on a bench.", aiTranslation: "We sat on a bench." },
    ]);
  });

  it("finds the row when one above was removed meanwhile", () => {
    expect(withTranslation([bench], 1, bench.text, "We sat on a bench.")[0].translation).toBe("We sat on a bench.");
  });

  it("leaves the rows alone when the example was edited, removed or translated meanwhile", () => {
    const edited = [{ ...bench, text: "Nos sentamos en el banco." }];
    expect(withTranslation(edited, 0, bench.text, "We sat on a bench.")).toBe(edited);
    const typed = [{ ...bench, translation: "We sat down on a bench." }];
    expect(withTranslation(typed, 0, bench.text, "We sat on a bench.")).toBe(typed);
    expect(withTranslation([], 0, bench.text, "We sat on a bench.")).toEqual([]);
  });
});
