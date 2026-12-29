import { describe, expect, it } from "vitest";
import { savedNames, savedPositions } from "./savedWords";
import { splitText } from "./textTokens";

/** The words of `body` that get marked, paragraph by paragraph. */
function markedWords(body: string, names: string[]): string[][] {
  const saved = savedNames(names);
  return splitText(body).map((paragraph) => {
    const marked = savedPositions(paragraph.tokens, saved);
    return paragraph.tokens.filter((_, i) => marked.has(i)).map((token) => token.text);
  });
}

describe("saved words", () => {
  it("matches the same spelling, ignoring case", () => {
    expect(markedWords("Gato, madrid y JAMÁS. Gatos no.", ["gato", "Madrid", "jamás"])).toEqual([
      ["Gato", "madrid", "JAMÁS"],
    ]);
  });

  it("treats a composed and a decomposed accent as the same letter", () => {
    expect(markedWords("Jam\u00e1s.", ["jama\u0301s"])).toEqual([["Jam\u00e1s"]]);
  });

  it("matches Korean as written", () => {
    expect(markedWords("책을 먹었어요 책", ["책", "먹다"])).toEqual([["책"]]);
  });

  it("compares a name without spaces as it is", () => {
    expect(markedWords("A well-known sol.", [" sol ", "well-known"])).toEqual([["well-known", "sol"]]);
  });
});

describe("saved phrases", () => {
  it("marks every word of a phrase, ignoring case and punctuation between them", () => {
    expect(markedWords("¡Qué día de perros! Vaya, DÍA, de perros.", ["día de perros"])).toEqual([
      ["día", "de", "perros", "DÍA", "de", "perros"],
    ]);
  });

  it("finds a phrase across a line break, but not across paragraphs", () => {
    expect(markedWords("beat the\ncase\n\nbeat the\n\ncase", ["beat the case"])).toEqual([
      ["beat", "the", "case"],
      [],
      [],
    ]);
  });

  it("doesn't mark part of a phrase, or the words out of order", () => {
    expect(markedWords("Un día de lluvia. Perros de día.", ["día de perros"])).toEqual([[]]);
  });

  it("marks overlapping phrases and a phrase that starts with a saved word", () => {
    expect(markedWords("a la larga lista y otro día de perros", ["a la larga", "la larga lista", "día"])).toEqual([
      ["a", "la", "larga", "lista", "día"],
    ]);
  });

  it("marks two phrases with the same first word", () => {
    expect(markedWords("dar la lata, dar a luz", ["dar la lata", "dar a luz"])).toEqual([
      ["dar", "la", "lata", "dar", "a", "luz"],
    ]);
  });

  it("splits a phrase's name like the text, so its punctuation doesn't count", () => {
    expect(markedWords("Qué va, hombre.", ["¡qué va!"])).toEqual([["Qué", "va"]]);
  });
});
