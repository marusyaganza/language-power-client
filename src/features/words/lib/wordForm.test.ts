import { describe, expect, it } from "vitest";
import type { Word } from "../schemas";
import {
  cleanExamples,
  emptyWordForm,
  genderFromFl,
  isOptionalUrl,
  orderDefs,
  partOfSpeechOptions,
  toWordCreate,
  toWordUpdate,
  wordFormValidation,
  wordToFormValues,
  type WordFormValues,
} from "./wordForm";

const word: Word = {
  id: 7,
  uuid: null,
  name: "ballena",
  language: "es",
  stems: [],
  defs: ["whale", "big person"],
  fl: "noun",
  audio_url: null,
  transcription: "ba'ʎena",
  img_url: "https://img/whale.png",
  img_desc: "A blue whale",
  examples: [{ text: "La ballena azul.", translation: null }],
  saved: true,
  offensive: false,
};

describe("orderDefs", () => {
  it("puts the main definition first and keeps the rest in order", () => {
    expect(orderDefs(["a", "b", "c"], 2)).toEqual(["c", "a", "b"]);
  });

  it("trims and drops blank definitions, including a blank main one", () => {
    expect(orderDefs([" a ", "  ", "b"], 1)).toEqual(["a", "b"]);
  });
});

describe("cleanExamples", () => {
  it("trims, drops blank examples and turns empty translations into null", () => {
    expect(
      cleanExamples(
        [
          { text: " Hola ", translation: " Hi " },
          { text: "   ", translation: "ignored" },
          { text: "Adiós", translation: "" },
        ],
        true,
      ),
    ).toEqual([
      { text: "Hola", translation: "Hi" },
      { text: "Adiós", translation: null },
    ]);
  });

  it("drops translations when they're hidden", () => {
    expect(cleanExamples([{ text: "Hello", translation: "stale" }], false)).toEqual([
      { text: "Hello", translation: null },
    ]);
  });
});

describe("toWordCreate", () => {
  it("builds a WordCreate from the form", () => {
    const values: WordFormValues = {
      ...emptyWordForm(),
      name: " gato ",
      fl: "masculine noun",
      defs: ["", "cat", "tomcat"],
      mainDefIndex: 2,
      examples: [{ text: "El gato.", translation: "The cat." }],
      imgUrl: "  ",
    };

    expect(toWordCreate(values, "es")).toEqual({
      uuid: null,
      name: "gato",
      language: "es",
      stems: [],
      fl: "masculine noun",
      transcription: null,
      defs: ["tomcat", "cat"],
      examples: [{ text: "El gato.", translation: "The cat." }],
      audio_url: null,
      img_url: null,
      img_desc: null,
      etymology: null,
      notes: null,
      gender: "masculine",
    });
  });

  it("sends no gender for a part of speech without one", () => {
    expect(toWordCreate({ ...emptyWordForm(), name: "run", fl: "verb", defs: ["move fast"] }, "en").gender).toBeNull();
  });
});

describe("partOfSpeechOptions", () => {
  const values = (language: string) => partOfSpeechOptions(language).map((o) => o.value);

  it("offers gendered nouns in a language with grammatical gender", () => {
    expect(values("es")).toEqual(expect.arrayContaining(["masculine noun", "feminine noun", "masculine or feminine noun"]));
    expect(values("es")).not.toContain("noun");
  });

  it("offers a plain noun otherwise", () => {
    expect(values("en")).toContain("noun");
    expect(values("en")).not.toContain("masculine noun");
  });

  it("adds Korean's own kinds before Other, and only for Korean", () => {
    expect(values("ko").slice(-4)).toEqual(["particle", "grammar pattern", "proverb", "other"]);
    expect(values("en")).not.toContain("grammar pattern");
  });
});

describe("genderFromFl", () => {
  it("reads the gender from the part of speech", () => {
    expect(genderFromFl("masculine noun")).toBe("masculine");
    expect(genderFromFl("feminine noun")).toBe("feminine");
    expect(genderFromFl("masculine or feminine noun")).toBe("both");
    expect(genderFromFl("noun")).toBeNull();
    expect(genderFromFl("verb")).toBeNull();
  });
});

describe("wordToFormValues / toWordUpdate", () => {
  it("round-trips an unchanged word", () => {
    expect(toWordUpdate(wordToFormValues(word), word.language)).toEqual({
      defs: ["whale", "big person"],
      examples: [{ text: "La ballena azul.", translation: null }],
      audio_url: null,
      img_url: "https://img/whale.png",
      img_desc: "A blue whale",
      etymology: null,
      notes: null,
    });
  });

  it("sends etymology and notes with their line breaks, and null once cleared", () => {
    const saved = { ...word, etymology: "From Latin ballaena.", notes: "Feminine,\neven for a male." };
    const values = wordToFormValues(saved);
    expect(toWordUpdate(values, "es")).toMatchObject({ etymology: saved.etymology, notes: saved.notes });
    expect(toWordUpdate({ ...values, etymology: "", notes: " \n " }, "es")).toMatchObject({
      etymology: null,
      notes: null,
    });
  });

  it("creates a word with its etymology and notes", () => {
    const values = { ...emptyWordForm(), name: "galore", fl: "adjective", defs: ["in plenty"], etymology: "Irish", notes: "a\nb" };
    expect(toWordCreate(values, "en")).toMatchObject({ etymology: "Irish", notes: "a\nb" });
  });

  it("applies a new main definition", () => {
    const values = { ...wordToFormValues(word), mainDefIndex: 1 };
    expect(toWordUpdate(values, "es").defs).toEqual(["big person", "whale"]);
  });

  it("sends generated audio as its token, never with an audio_url", () => {
    const values = { ...wordToFormValues(word), audioUrl: "https://old/a.mp3", audioToken: "tok", audioPreview: "data:" };
    const update = toWordUpdate(values, "es");
    expect(update.audio_token).toBe("tok");
    expect("audio_url" in update).toBe(false);
  });

  it("sends no token when nothing was generated", () => {
    expect("audio_token" in toWordUpdate(wordToFormValues(word), "es")).toBe(false);
  });

  it("starts with no generated audio", () => {
    expect(wordToFormValues(word)).toMatchObject({ audioToken: null, audioPreview: null });
    expect(emptyWordForm()).toMatchObject({ audioToken: null, audioPreview: null });
  });

  it("sends a picked image as its pick, never with an img_url", () => {
    const values = {
      ...wordToFormValues(word),
      imgPick: { source: "pixabay", id: "195893" },
      imgPreview: "https://pixabay.com/get/a_640.jpg",
    };
    const update = toWordUpdate(values, "es");
    expect(update.img_pick).toEqual({ source: "pixabay", id: "195893" });
    expect("img_url" in update).toBe(false);
    expect(update.img_desc).toBe("A blue whale");
  });

  it("sends no pick when no image was picked", () => {
    expect("img_pick" in toWordUpdate(wordToFormValues(word), "es")).toBe(false);
  });

  it("starts with no picked image", () => {
    expect(wordToFormValues(word)).toMatchObject({ imgPick: null, imgPreview: null });
    expect(emptyWordForm()).toMatchObject({ imgPick: null, imgPreview: null });
  });
});

describe("wordFormValidation", () => {
  it("requires name and part of speech only when creating", () => {
    expect(wordFormValidation("create", "es").name("  ")).toBe("Enter the word");
    expect(wordFormValidation("create", "es").fl(null)).toBe("Choose a part of speech");
    expect(wordFormValidation("edit", "es").name("")).toBeNull();
    expect(wordFormValidation("edit", "es").fl(null)).toBeNull();
    expect(wordFormValidation("create", "es").fl("masculine noun")).toBeNull();
    // chosen before switching from Spanish to English
    expect(wordFormValidation("create", "en").fl("masculine noun")).toBe("Choose a part of speech");
  });

  it("requires at least one non-blank definition", () => {
    expect(wordFormValidation("edit", "es").defs(["", "  "])).toBe("Add at least one definition");
    expect(wordFormValidation("edit", "es").defs(["", "ok"])).toBeNull();
  });
});

describe("wordFormValidation limits", () => {
  const create = wordFormValidation("create", "es");
  const edit = wordFormValidation("edit", "es");

  it("limits the word and transcription to 100 characters, in create only", () => {
    expect(create.name("a".repeat(100))).toBeNull();
    expect(create.name("a".repeat(101))).toBe("At most 100 characters");
    expect(create.transcription("a".repeat(101))).toBe("At most 100 characters");
    expect(edit.name("a".repeat(101))).toBeNull();
    expect(edit.transcription("a".repeat(101))).toBeNull();
  });

  it("counts characters like the server, after trimming", () => {
    expect(create.name(`  ${"a".repeat(100)}  `)).toBeNull();
    // 100 emoji are 200 UTF-16 units but 100 characters.
    expect(create.name("😀".repeat(100))).toBeNull();
  });

  it("allows at most 10 definitions of 1,000 characters, ignoring blanks", () => {
    expect(edit.defs([...Array(10).fill("def"), ""])).toBeNull();
    expect(edit.defs(Array(11).fill("def"))).toBe("At most 10 definitions");
    expect(edit.defs(["a".repeat(1000)])).toBeNull();
    expect(edit.defs(["ok", "a".repeat(1001)])).toBe("Each definition can be at most 1,000 characters");
  });

  it("allows at most 50 examples, with text and translation up to 500 characters", () => {
    const example = { text: "ok", translation: "" };
    expect(edit.examples([...Array(50).fill(example), { text: " ", translation: "" }])).toBeNull();
    expect(edit.examples(Array(51).fill(example))).toBe("At most 50 examples");
    expect(edit.examples([{ text: "a".repeat(500), translation: "b".repeat(500) }])).toBeNull();
    const longText = "Each example and translation can be at most 500 characters";
    expect(edit.examples([{ text: "a".repeat(501), translation: "" }])).toBe(longText);
    expect(edit.examples([{ text: "ok", translation: "b".repeat(501) }])).toBe(longText);
  });

  it("limits links to 2,048 characters and the image description to 1,000", () => {
    const url = "https://example.com/";
    expect(edit.imgUrl(url + "a".repeat(2048 - url.length))).toBeNull();
    expect(edit.imgUrl(url + "a".repeat(2049 - url.length))).toBe("At most 2,048 characters");
    expect(edit.audioUrl("ftp://example.com/a.mp3")).toBe("Enter a full link, starting with http:// or https://");
    expect(edit.imgDesc("a".repeat(1000))).toBeNull();
    expect(edit.imgDesc("a".repeat(1001))).toBe("At most 1,000 characters");
  });

  it("limits etymology and notes to 2,000 characters each", () => {
    for (const validate of [edit.etymology, edit.notes]) {
      expect(validate("a".repeat(2000))).toBeNull();
      expect(validate("a".repeat(2001))).toBe("At most 2,000 characters");
    }
  });
});

describe("isOptionalUrl", () => {
  it("accepts blank and http(s) links", () => {
    expect(isOptionalUrl("")).toBe(true);
    expect(isOptionalUrl("  ")).toBe(true);
    expect(isOptionalUrl("https://media.merriam-webster.com/audio/hola.mp3")).toBe(true);
    expect(isOptionalUrl(" http://img.test/cat.png ")).toBe(true);
  });

  it("rejects text, relative paths and other schemes", () => {
    expect(isOptionalUrl("cat.png")).toBe(false);
    expect(isOptionalUrl("www.img.test/cat.png")).toBe(false);
    expect(isOptionalUrl("/images/cat.png")).toBe(false);
    expect(isOptionalUrl("javascript:alert(1)")).toBe(false);
    expect(isOptionalUrl("ftp://files.test/cat.png")).toBe(false);
  });
});
