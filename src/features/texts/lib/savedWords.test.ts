import { describe, expect, it } from "vitest";
import { comparableWord, savedWordSet } from "./savedWords";

describe("savedWordSet", () => {
  it("matches the same spelling, ignoring case", () => {
    const saved = savedWordSet(["gato", "Madrid", "jamás"]);
    expect(saved.has(comparableWord("Gato"))).toBe(true);
    expect(saved.has(comparableWord("madrid"))).toBe(true);
    expect(saved.has(comparableWord("JAMÁS"))).toBe(true);
    // Other forms aren't guessed.
    expect(saved.has(comparableWord("gatos"))).toBe(false);
  });

  it("treats a composed and a decomposed accent as the same letter", () => {
    const saved = savedWordSet(["jama\u0301s"]);
    expect(saved.has(comparableWord("jam\u00e1s"))).toBe(true);
  });

  it("matches Korean as written", () => {
    const saved = savedWordSet(["책", "먹다"]);
    expect(saved.has(comparableWord("책"))).toBe(true);
    expect(saved.has(comparableWord("먹었어요"))).toBe(false);
  });

  it("leaves out names with a space, which one word of a text can't match", () => {
    expect([...savedWordSet(["a la larga", " sol ", "well-known"])]).toEqual(["sol", "well-known"]);
  });
});
