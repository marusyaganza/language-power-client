import { describe, expect, it } from "vitest";
import { splitText, type Token } from "./textTokens";

function words(body: string): string[] {
  return splitText(body).flatMap((p) => p.tokens.filter((t) => t.kind === "word").map((t) => t.text));
}

function joined(body: string): string {
  return splitText(body)
    .flatMap((p) => p.tokens.map((t: Token) => t.text))
    .join("");
}

describe("splitText", () => {
  it("finds English words, keeping apostrophes and hyphens inside them", () => {
    expect(words("Don't stop, it's a well-known song.")).toEqual(["Don't", "stop", "it's", "a", "well-known", "song"]);
    // A typographic apostrophe too; one next to a hyphen isn't between letters, so it splits.
    expect(words("We’re here — rock-'n'-roll")).toEqual(["We’re", "here", "rock", "n", "roll"]);
  });

  it("treats accented letters and ñ as letters, and Spanish ¿ ¡ as punctuation", () => {
    expect(words("¿Qué pasa, señor? ¡Acompáñeme!")).toEqual(["Qué", "pasa", "señor", "Acompáñeme"]);
    // An accent typed as a combining mark (e + U+0301) stays in the word.
    expect(words("cafe\u0301 solo")).toEqual(["cafe\u0301", "solo"]);
  });

  it("keeps a Korean word with its particle", () => {
    expect(words("책을 읽었어요. 저는 학생이에요!")).toEqual(["책을", "읽었어요", "저는", "학생이에요"]);
  });

  it("doesn't make numbers, timestamps or punctuation clickable", () => {
    expect(words("1\n00:00:38,958 --> 00:00:41,458\n- Gracias.")).toEqual(["Gracias"]);
    expect(words("Beretta 9 mm, 44 millones... 6578.")).toEqual(["Beretta", "mm", "millones"]);
    expect(words("'quoted' -dash-")).toEqual(["quoted", "dash"]);
  });

  it("joins back into exactly the text", () => {
    const body = "  Line one.\n\n\nLine two, ¿sí?\r\n\n- Last  ";
    expect(joined(body)).toBe(body);
  });

  it("splits paragraphs at blank lines and numbers words across them", () => {
    const paragraphs = splitText("uno dos\ntres\n\ncuatro");
    expect(paragraphs).toHaveLength(2);
    const all = paragraphs.flatMap((p) => p.tokens).filter((t) => t.kind === "word");
    expect(all.map((t) => [t.text, t.index])).toEqual([["uno", 0], ["dos", 1], ["tres", 2], ["cuatro", 3]]);
  });

  it("gives each word its position in the text", () => {
    const body = "¿Qué?\n\nNada, aquí.";
    for (const token of splitText(body).flatMap((p) => p.tokens)) {
      if (token.kind === "word") expect(body.slice(token.start, token.start + token.text.length)).toBe(token.text);
    }
  });
});
