import { describe, expect, it } from "vitest";
import { characterCount, TEXT_LIMITS, textFormValidation, toTextCreate, toTextUpdate } from "./textForm";

describe("textFormValidation", () => {
  it("needs a body that isn't blank", () => {
    expect(textFormValidation.body("")).toBe("Paste or type a text");
    expect(textFormValidation.body(" \n\t ")).toBe("Paste or type a text");
    expect(textFormValidation.body("Hola")).toBeNull();
  });

  it("counts the body's characters as the server does, spaces included", () => {
    expect(textFormValidation.body("a".repeat(TEXT_LIMITS.body))).toBeNull();
    expect(textFormValidation.body("a".repeat(TEXT_LIMITS.body) + " ")).toBe("At most 100,000 characters");
    // An emoji is two UTF-16 units but one character.
    expect(textFormValidation.body("😀".repeat(TEXT_LIMITS.body))).toBeNull();
  });

  it("checks the title after trimming", () => {
    expect(textFormValidation.title(` ${"t".repeat(TEXT_LIMITS.title)} `)).toBeNull();
    expect(textFormValidation.title("t".repeat(TEXT_LIMITS.title + 1))).toBe("At most 200 characters");
  });
});

describe("characterCount", () => {
  it("counts code points", () => {
    expect(characterCount("가나")).toBe(2);
    expect(characterCount("😀a")).toBe(2);
  });
});

describe("request bodies", () => {
  const values = { title: "  Berlín  ", language: "es", body: "  Hola\nAdiós  " };

  it("trims the title and keeps the body as typed", () => {
    expect(toTextCreate(values)).toEqual({ title: "Berlín", language: "es", body: "  Hola\nAdiós  " });
    expect(toTextUpdate(values)).toEqual({ title: "Berlín", body: "  Hola\nAdiós  " });
  });

  it("sends a blank title as null, so an edit removes it", () => {
    expect(toTextCreate({ ...values, title: "   " }).title).toBeNull();
    expect(toTextUpdate({ ...values, title: "" })).toEqual({ title: null, body: values.body });
  });
});
