import { describe, expect, it } from "vitest";
import { canGenerateExample, exampleLimitText, exampleRequest, withGeneratedExample } from "./exampleGeneration";
import { emptyWordForm, WORD_LIMITS, type WordFormValues } from "./wordForm";

const values = (fields: Partial<WordFormValues>): WordFormValues => ({ ...emptyWordForm(), ...fields });
const generated = { text: "Mi casa es azul.", translation: "My house is blue.", examples_left: null };

describe("exampleRequest", () => {
  it("sends the chosen definition, trimmed, and the written examples", () => {
    const form = values({
      name: " casa ",
      fl: "feminine noun",
      defs: ["house", " home "],
      examples: [
        { text: "La casa es grande.", translation: "" },
        { text: "  ", translation: "" },
      ],
    });
    expect(exampleRequest(form, "es", ["casas"], 1)).toEqual({
      name: "casa",
      language: "es",
      fl: "feminine noun",
      definition: "home",
      stems: ["casas"],
      existing_examples: ["La casa es grande."],
    });
  });

  it("sends an empty part of speech when none is chosen yet", () => {
    expect(exampleRequest(values({ name: "casa", defs: ["house"] }), "es", [], 0).fl).toBe("");
  });
});

describe("canGenerateExample", () => {
  it("needs the word and that definition", () => {
    expect(canGenerateExample(values({ name: "casa", defs: ["house", ""] }), 0)).toBe(true);
    expect(canGenerateExample(values({ name: "casa", defs: ["house", ""] }), 1)).toBe(false);
    expect(canGenerateExample(values({ name: " ", defs: ["house"] }), 0)).toBe(false);
  });

  it("needs room for one more example, or an empty row to fill", () => {
    const full = Array.from({ length: WORD_LIMITS.examples }, () => ({ text: "x", translation: "" }));
    expect(canGenerateExample(values({ name: "casa", defs: ["house"], examples: full }), 0)).toBe(false);
    const withEmpty = [...full.slice(1), { text: "", translation: "" }];
    expect(canGenerateExample(values({ name: "casa", defs: ["house"], examples: withEmpty }), 0)).toBe(true);
  });
});

describe("withGeneratedExample", () => {
  it("adds a row", () => {
    expect(withGeneratedExample([{ text: "Hola.", translation: "" }], generated)).toEqual([
      { text: "Hola.", translation: "" },
      { text: "Mi casa es azul.", translation: "My house is blue." },
    ]);
  });

  it("fills the last row if it's empty", () => {
    expect(withGeneratedExample([{ text: " ", translation: "" }], generated)).toEqual([
      { text: "Mi casa es azul.", translation: "My house is blue." },
    ]);
  });

  it("fills an empty row in the middle when the last row is written", () => {
    expect(
      withGeneratedExample(
        [
          { text: "Hola.", translation: "" },
          { text: "", translation: "" },
          { text: "Adiós.", translation: "" },
        ],
        generated,
      ),
    ).toEqual([
      { text: "Hola.", translation: "" },
      { text: "Mi casa es azul.", translation: "My house is blue." },
      { text: "Adiós.", translation: "" },
    ]);
  });

  it("has a place for the example whenever the button is on", () => {
    const full = Array.from({ length: WORD_LIMITS.examples }, () => ({ text: "x", translation: "" }));
    const emptyInMiddle = full.with(1, { text: "", translation: "" });
    expect(canGenerateExample(values({ name: "casa", defs: ["house"], examples: emptyInMiddle }), 0)).toBe(true);
    expect(withGeneratedExample(emptyInMiddle, generated)[1]).toEqual({
      text: "Mi casa es azul.",
      translation: "My house is blue.",
    });
  });

  it("leaves no translation as an empty field", () => {
    expect(withGeneratedExample([], { ...generated, translation: null })).toEqual([
      { text: "Mi casa es azul.", translation: "" },
    ]);
  });

  it("adds nothing past the limit", () => {
    const full = Array.from({ length: WORD_LIMITS.examples }, () => ({ text: "x", translation: "" }));
    expect(withGeneratedExample(full, generated)).toBe(full);
  });
});

describe("exampleLimitText", () => {
  it("counts the examples left", () => {
    expect(exampleLimitText(4, 5, "Spanish")).toBe("4 of 5 Spanish AI examples left");
    expect(exampleLimitText(1, 1, "English")).toBe("1 of 1 English AI example left");
  });

  it("says when none are left", () => {
    expect(exampleLimitText(0, 5, "Korean")).toBe(
      "No Korean AI examples left in this demo. You can still write your own.",
    );
  });

  it("shows nothing when examples aren't limited", () => {
    expect(exampleLimitText(null, null, "English")).toBeNull();
  });
});
