import { describe, expect, it } from "vitest";
import { MAX_EXAMPLE_LENGTH, sentenceAround } from "./sentence";

/** The sentence around the first occurrence of `word` in `body`. */
function around(body: string, word: string): string {
  const start = body.indexOf(word);
  return sentenceAround(body, start, start + word.length);
}

describe("sentenceAround", () => {
  it("goes from the previous sentence end to the next, with its punctuation", () => {
    const body = "Mi gato duerme. ¿Qué pasa aquí? ¡Venga, hombre! Pues... nada";
    expect(around(body, "gato")).toBe("Mi gato duerme.");
    expect(around(body, "pasa")).toBe("¿Qué pasa aquí?");
    expect(around(body, "hombre")).toBe("¡Venga, hombre!");
    expect(around(body, "Pues")).toBe("Pues...");
    expect(around(body, "nada")).toBe("nada");
  });

  it("stops at line breaks, as subtitle lines do", () => {
    const body = "00:00:58,291 --> 00:01:00,666\nun día de perros en un día maravilloso.\n\n4\n";
    expect(around(body, "perros")).toBe("un día de perros en un día maravilloso.");
    expect(around("Esta es mi banda, una de las tres\ncon las que he robado", "banda")).toBe("Esta es mi banda, una de las tres");
  });

  it("works for Korean", () => {
    expect(around("책을 읽었어요. 저는 학생이에요!", "학생이에요")).toBe("저는 학생이에요!");
  });

  it("keeps a sentence of exactly 500 characters whole", () => {
    const sentence = `${"palabra ".repeat(62)}gat.`; // 496 + 4
    expect([...sentence]).toHaveLength(MAX_EXAMPLE_LENGTH);
    expect(around(sentence, "palabra")).toBe(sentence);
  });

  it("cuts a longer sentence at spaces around the word, with … where it's cut", () => {
    const words = Array.from({ length: 200 }, (_, i) => `w${i}`);
    words[150] = "gato";
    const body = `${words.join(" ")}.`;

    const cut = around(body, "gato");

    expect([...cut].length).toBeLessThanOrEqual(MAX_EXAMPLE_LENGTH);
    expect(cut).toContain(" gato ");
    expect(cut.startsWith("…w")).toBe(true);
    expect(cut.endsWith("…") || cut.endsWith(".")).toBe(true);
    // Only whole words: every piece is one of the text's words.
    for (const piece of cut.replace(/^…|…$|\.$/g, "").split(" ")) expect(words).toContain(piece);
  });

  it("keeps the start of a long sentence when the word is near it", () => {
    const body = `El gato ${"come mucho ".repeat(100)}y duerme.`;
    const cut = around(body, "gato");
    expect(cut.startsWith("El gato come")).toBe(true);
    expect(cut.endsWith("…")).toBe(true);
    expect([...cut].length).toBeLessThanOrEqual(MAX_EXAMPLE_LENGTH);
  });

  it("counts characters as the API does: an emoji is one", () => {
    const body = `${"😀 ".repeat(249)}gato.`; // 498 + 5 = 503 characters, 1,000-odd UTF-16 units
    const cut = around(body, "gato");
    expect([...cut].length).toBeLessThanOrEqual(MAX_EXAMPLE_LENGTH);
    expect(cut.endsWith("gato.")).toBe(true);
    expect(cut.startsWith("…")).toBe(true);
  });
});
