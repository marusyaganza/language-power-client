import { describe, expect, it } from "vitest";
import { firstWhere, indexWords, MAX_PHRASE_WORDS, phraseBetween } from "./selection";
import { splitText } from "./textTokens";

function between(body: string, a: number, b: number) {
  return phraseBetween(body, indexWords(splitText(body)), a, b);
}

describe("indexWords", () => {
  it("numbers the words across paragraphs, each with its paragraph", () => {
    const words = indexWords(splitText("Hola, amigo.\n\nAdiós."));
    expect(words.map(({ word, paragraph }) => [word.index, word.text, paragraph])).toEqual([
      [0, "Hola", 0],
      [1, "amigo", 0],
      [2, "Adiós", 1],
    ]);
  });
});

describe("phraseBetween", () => {
  const body = "Pete beat the case, he pleaded insane.";

  it("covers whole words, from the first's start to the last's end", () => {
    expect(between(body, 1, 3)).toEqual({ phrase: { text: "beat the case", start: 5, end: 18, first: 1, last: 3 } });
  });

  it("takes the words in either order, as a selection made backwards", () => {
    expect(between(body, 3, 1)).toEqual(between(body, 1, 3));
  });

  it("keeps the punctuation between the words, but not after the last", () => {
    expect(between(body, 3, 4)).toMatchObject({ phrase: { text: "case, he" } });
  });

  it("collapses a line break inside the phrase to a space", () => {
    expect(between("both carrot\nand  stick", 1, 3)).toMatchObject({ phrase: { text: "carrot and stick" } });
  });

  it("is null for one word, which is clicked instead", () => {
    expect(between(body, 2, 2)).toBeNull();
  });

  it("is null for words that aren't there", () => {
    expect(between(body, 5, 9)).toBeNull();
  });

  it("refuses words in two paragraphs", () => {
    expect(between("Uno dos.\n\nTres cuatro.", 1, 2)).toEqual({ error: "Select words within one paragraph" });
  });

  it("allows a line break, which isn't a new paragraph", () => {
    expect(between("Uno dos\ntres", 1, 2)).toMatchObject({ phrase: { text: "dos tres" } });
  });

  it("refuses more than the most words", () => {
    const many = Array.from({ length: MAX_PHRASE_WORDS + 1 }, (_, i) => `w${"a".repeat(i + 1)}`).join(" ");
    expect(between(many, 0, MAX_PHRASE_WORDS - 1)).toHaveProperty("phrase");
    expect(between(many, 0, MAX_PHRASE_WORDS)).toEqual({ error: "Select at most 10 words" });
  });

  it("refuses more than a name's 100 characters, counted as the API counts them", () => {
    const long = `${"a".repeat(60)} ${"b".repeat(39)}`; // 100 characters
    expect(between(long, 0, 1)).toHaveProperty("phrase");
    expect(between(`${long}b`, 0, 1)).toEqual({ error: "Select at most 100 characters" });
    // Hangul is one character each, like Python's len().
    expect(between(`${"가".repeat(50)} ${"나".repeat(49)}`, 0, 1)).toHaveProperty("phrase");
  });
});

describe("firstWhere", () => {
  it("finds where the test starts holding", () => {
    expect(firstWhere(10, (i) => i >= 7)).toBe(7);
    expect(firstWhere(10, () => true)).toBe(0);
  });

  it("is the count when it never holds", () => {
    expect(firstWhere(10, () => false)).toBe(10);
    expect(firstWhere(0, () => true)).toBe(0);
  });
});
