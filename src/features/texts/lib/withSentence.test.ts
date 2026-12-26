import { describe, expect, it } from "vitest";
import type { Word } from "@/features/words";
import { withSentence } from "./withSentence";

const word: Word = {
  uuid: "es-gato",
  name: "gato",
  language: "es",
  stems: [],
  defs: ["cat"],
  fl: "noun",
  audio_url: null,
  transcription: null,
  img_url: null,
  img_desc: null,
  examples: [{ text: "El gato negro.", translation: "The black cat." }],
  saved: false,
  offensive: false,
};

describe("withSentence", () => {
  it("puts the sentence first, before the dictionary's examples, without a translation", () => {
    expect(withSentence(word, "Mi gato duerme.").examples).toEqual([
      { text: "Mi gato duerme.", translation: null },
      { text: "El gato negro.", translation: "The black cat." },
    ]);
  });

  it("doesn't repeat a dictionary example with the same text", () => {
    expect(withSentence(word, "El gato negro.").examples).toEqual([{ text: "El gato negro.", translation: null }]);
  });

  it("keeps at most the API's 50 examples", () => {
    const many = { ...word, examples: Array.from({ length: 50 }, (_, i) => ({ text: `Ejemplo ${i}.` })) };
    const examples = withSentence(many, "Mi gato duerme.").examples;
    expect(examples).toHaveLength(50);
    expect(examples[0].text).toBe("Mi gato duerme.");
    expect(examples[49].text).toBe("Ejemplo 48.");
  });
});
