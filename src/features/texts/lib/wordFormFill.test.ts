import { describe, expect, it } from "vitest";
import { wordFormValues } from "./wordFormFill";

const FILL = {
  name: "estar hecho polvo",
  fl: "idiom",
  definition: "to be exhausted (informal)",
  translation: "I was worn out.",
};

describe("wordFormValues", () => {
  it("takes the AI's values, with the sentence as the example and its translation", () => {
    const values = wordFormValues("estaba hecho polvo", "Estaba hecho polvo.", FILL);
    expect(values).toMatchObject({
      name: "estar hecho polvo",
      fl: "idiom",
      defs: ["to be exhausted (informal)"],
      mainDefIndex: 0,
      examples: [{ text: "Estaba hecho polvo.", translation: "I was worn out." }],
      notes: "",
    });
  });

  it("leaves the translation empty when the AI gave none", () => {
    const values = wordFormValues("beat the case", "Pete beat the case", { ...FILL, translation: null });
    expect(values.examples).toEqual([{ text: "Pete beat the case", translation: "" }]);
  });

  it("without the AI, starts a phrase as a phrase named as selected", () => {
    expect(wordFormValues("día de perros", "¡Vaya día de perros!", null)).toMatchObject({
      name: "día de perros",
      fl: "phrase",
      defs: [""],
      examples: [{ text: "¡Vaya día de perros!", translation: "" }],
    });
  });

  it("without the AI, leaves one word's part of speech to choose", () => {
    expect(wordFormValues("ole", "same ole knife", null).fl).toBeNull();
  });
});
