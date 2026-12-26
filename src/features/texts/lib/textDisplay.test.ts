import { describe, expect, it } from "vitest";
import { formatLength, parseTextId, previewOf, textLabel } from "./textDisplay";

describe("textLabel", () => {
  it("is the title when there is one", () => {
    expect(textLabel("Berlín 1", "Hola", 4)).toBe("Berlín 1");
  });

  it("is the start of the body on one line, with … when the body goes on", () => {
    const preview = "Line one\n\nline   two " + "x".repeat(39); // 60 characters
    expect(textLabel(null, preview, 61)).toBe(`Line one line two ${"x".repeat(39)}…`);
    expect(textLabel(null, "Hola, ¿qué tal?\n", 16)).toBe("Hola, ¿qué tal?");
  });

  it("has a name when the body starts with only spaces and line breaks", () => {
    expect(textLabel(null, "\n".repeat(60), 500)).toBe("Untitled text");
  });
});

describe("previewOf", () => {
  it("takes 60 characters, not UTF-16 units", () => {
    expect(previewOf("😀".repeat(70))).toBe("😀".repeat(60));
    expect(previewOf("short")).toBe("short");
  });
});

describe("formatLength", () => {
  it("groups thousands", () => {
    expect(formatLength(1)).toBe("1 character");
    expect(formatLength(34567)).toBe("34,567 characters");
  });
});

describe("parseTextId", () => {
  it("accepts the ids the server can have", () => {
    expect(parseTextId("1")).toBe(1);
    expect(parseTextId(String(2 ** 31 - 1))).toBe(2 ** 31 - 1);
  });

  it("refuses anything else", () => {
    for (const param of [undefined, "", "0", "-1", "01", "1.5", "abc", "new", String(2 ** 31)]) {
      expect(parseTextId(param), String(param)).toBeNull();
    }
  });
});
