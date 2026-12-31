// Saving a phrase from a text with a word form filled by AI (texts-3 W9), against the API's mock generator:
// it knows "beat the case", "día de perros" and "ole", makes the rest up, and refuses "unfillable".
// Needs TEXTS_ENABLED and EXAMPLE_GENERATORS on.

const BUTCHER_PETE = "Pete beat the case, he pleaded insane.";

/** Saves a text through the API and opens it for reading. */
function readText(body: string, language: string) {
  cy.request("POST", "/api/texts", { title: "Phrases", body, language })
    .its("body.id")
    .then((id: number) => cy.visit(`/texts/${id}`));
}

function wordInText(word: string) {
  return cy.contains("[data-start]", new RegExp(`^${word}$`));
}

/** Selects from `fromOffset` letters into one word to `toOffset` letters into another, as a drag would. */
function selectText(fromWord: string, fromOffset: number, toWord: string, toOffset: number) {
  wordInText(fromWord).then(($from) =>
    wordInText(toWord).then(($to) => {
      const doc = $from[0].ownerDocument;
      const range = doc.createRange();
      range.setStart($from[0].firstChild as Node, fromOffset);
      range.setEnd($to[0].firstChild as Node, toOffset);
      const selection = doc.getSelection() as Selection;
      selection.removeAllRanges();
      selection.addRange(range);
    }),
  );
}

function panelNamed(name: string | RegExp) {
  return cy.findByRole("dialog", { name });
}

function vocabulary(language: string) {
  return cy.request(`/api/words/vocabulary?language=${language}`).its("body.items");
}

describe("Saving a phrase from a text", () => {
  beforeEach(() => {
    cy.signUp();
  });

  it("selects a phrase, gets the form filled, and saves it with its sentence", () => {
    readText(BUTCHER_PETE, "en");

    // From inside "beat" to inside "case": whole words.
    selectText("beat", 2, "case", 2);
    cy.findByText("beat the case").should("be.visible");
    cy.findByRole("button", { name: "Save phrase" }).click();

    panelNamed("New phrase").within(() => {
      cy.findByLabelText(/^word/i, { selector: "input" }).should("have.value", "beat the case");
      cy.findByRole("textbox", { name: "Definition 1" }).should(
        "have.value",
        "to be found not guilty, or have a charge dropped (slang)",
      );
      cy.findByDisplayValue(BUTCHER_PETE).should("be.visible");
      cy.findByRole("button", { name: "Save phrase" }).click();
    });
    cy.findByText('"beat the case" added to vocabulary').should("be.visible");
    panelNamed("New phrase").should("not.exist");
    // The selection went with it.
    cy.findByRole("button", { name: "Save phrase" }).should("not.exist");
    // The saved phrase is marked, each of its words, and only those (W10).
    for (const word of ["beat", "the", "case"]) wordInText(word).should("have.attr", "data-saved");
    for (const word of ["Pete", "he"]) wordInText(word).should("not.have.attr", "data-saved");

    vocabulary("en").then((items) => {
      expect(items.map((w: { name: string }) => w.name)).to.deep.eq(["beat the case"]);
      expect(items[0]).to.include({ fl: "idiom" });
      expect(items[0].examples[0]).to.include({ text: BUTCHER_PETE });
    });
  });

  it("selects a phrase with the keyboard and gets its sentence translated", () => {
    readText("¡Vaya día de perros!", "es");

    wordInText("día").focus();
    cy.focused().trigger("keydown", { key: "ArrowRight", shiftKey: true });
    cy.focused().should("have.text", "de").trigger("keydown", { key: "ArrowRight", shiftKey: true });
    cy.get("[data-range]").should("have.length", 3);
    cy.findByText("día de perros").should("be.visible");
    cy.focused().trigger("keydown", { key: "Enter" });

    panelNamed("New phrase").within(() => {
      cy.findByLabelText(/^word/i, { selector: "input" }).should("have.value", "día de perros");
      cy.findByDisplayValue("¡Vaya día de perros!").should("be.visible");
      cy.findByDisplayValue("What a lousy day.").should("be.visible");
    });
    cy.get("[data-range]").should("not.exist");
  });

  it("asks for another translation of the sentence than the one filled by AI", () => {
    cy.intercept("POST", "/api/examples/translate").as("translate");
    readText("¡Vaya día de perros!", "es");
    selectText("día", 0, "perros", 6);
    cy.findByRole("button", { name: "Save phrase" }).click();

    panelNamed("New phrase").within(() => {
      cy.findByDisplayValue("What a lousy day.").clear();
      cy.findByRole("button", { name: "Translate example 1 with AI" }).click();
      cy.findByDisplayValue("Another translation of the example (mock).").should("be.visible");
    });
    cy.wait("@translate").its("request.body.rejected").should("eq", "What a lousy day.");
  });

  it("clears the keyboard's range with Escape", () => {
    readText(BUTCHER_PETE, "en");

    wordInText("beat").focus();
    cy.focused().trigger("keydown", { key: "ArrowRight", shiftKey: true });
    cy.findByRole("button", { name: "Save phrase" }).should("be.visible");
    cy.focused().trigger("keydown", { key: "Escape" });
    cy.get("[data-range]").should("not.exist");
    cy.findByRole("button", { name: "Save phrase" }).should("not.exist");
  });

  it("says why a selection over two paragraphs can't be saved", () => {
    readText("Uno dos.\n\nTres cuatro.", "es");

    selectText("dos", 0, "Tres", 4);
    cy.findByText("Select words within one paragraph").should("be.visible");
    cy.findByRole("button", { name: "Save phrase" }).should("not.exist");
  });

  it("asks for another meaning", () => {
    readText(BUTCHER_PETE, "en");
    selectText("beat", 0, "case", 4);
    cy.findByRole("button", { name: "Save phrase" }).click();

    panelNamed("New phrase").within(() => {
      cy.findByRole("textbox", { name: "Definition 1" }).should("have.value", "to be found not guilty, or have a charge dropped (slang)");
      cy.findByRole("button", { name: "Try another meaning" }).click();
      cy.findByRole("textbox", { name: "Definition 1" }).should("have.value", "another meaning in this sentence (mock)");
    });
  });

  it("fills the form with AI for a clicked word, and goes back to the dictionary", () => {
    readText("Same ole knife.", "en");

    wordInText("ole").click();
    panelNamed("Look up in English").findByRole("button", { name: "Fill the form with AI" }).click();
    panelNamed("New word").within(() => {
      cy.findByRole("textbox", { name: "Definition 1" }).should("have.value", "old (informal)");
      cy.findByRole("button", { name: "Search the dictionary instead" }).click();
    });
    panelNamed("Look up in English").findByRole("textbox", { name: "Search a word" }).should("have.value", "ole");
  });

  it("opens the form to fill in by hand when the AI can't, and still saves it", () => {
    readText("Esto es unfillable.", "es");

    wordInText("unfillable").click();
    panelNamed(/^Look up in /).findByRole("button", { name: "Fill the form with AI" }).click();
    panelNamed("New word").within(() => {
      cy.findByText("Couldn't fill the form with AI").should("be.visible");
      cy.findByText(/^Couldn't fill the form, fill it in yourself/).should("be.visible");
      cy.findByLabelText(/^word/i, { selector: "input" }).should("have.value", "unfillable");
      cy.findByDisplayValue("Esto es unfillable.").should("be.visible");
      cy.findByLabelText(/^part of speech/i, { selector: "input" }).click();
    });
    cy.findByRole("option", { name: "Other" }).click();
    panelNamed("New word").within(() => {
      cy.findByRole("textbox", { name: "Definition 1" }).type("a word the AI can't explain");
      cy.findByRole("button", { name: "Save word" }).click();
    });
    cy.findByText('"unfillable" added to vocabulary').should("be.visible");
    vocabulary("es").its("0.defs").should("deep.eq", ["a word the AI can't explain"]);
  });

  it("says when the phrase is already in the vocabulary, and still saves another meaning", () => {
    const saved = { uuid: null, name: "beat the case", language: "en", fl: "idiom", defs: ["to win in court"] };
    cy.request("POST", "/api/words/save", saved);
    readText(BUTCHER_PETE, "en");

    selectText("beat", 0, "case", 4);
    cy.findByRole("button", { name: "Save phrase" }).click();
    panelNamed("New phrase").within(() => {
      cy.findByText(/is already in your vocabulary/).should("be.visible");
      cy.findByRole("button", { name: "Save phrase" }).click();
    });
    cy.findByText('"beat the case" added to vocabulary').should("be.visible");
    vocabulary("en").its("length").should("eq", 2);
  });
});
