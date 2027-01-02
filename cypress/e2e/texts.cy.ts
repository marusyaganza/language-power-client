// Texts: save, list, edit, delete (texts-1-mvp X2) and clean up subtitles (texts-2 S1). Needs TEXTS_ENABLED on.

/** Saves a text through the API; yields its id. */
function seedText(title: string, body: string, language = "es"): Cypress.Chainable<number> {
  return cy
    .request("POST", "/api/texts", { title, body, language })
    .then(({ status, body: text }) => {
      expect(status).to.eq(201);
      return text.id as number;
    });
}

describe("Texts", () => {
  beforeEach(() => {
    cy.signUp();
  });

  it("saves a new text and opens it for reading", () => {
    cy.visit("/words/search");
    cy.findByRole("navigation", { name: "Main" }).findByRole("link", { name: "Texts" }).click();
    cy.findByText("You have no Spanish texts yet.").should("be.visible");

    cy.findByRole("link", { name: "New text" }).click();
    cy.findByRole("textbox", { name: "Title" }).type("Berlín, episodio 1");
    cy.findByRole("textbox", { name: /^Text/ }).type("¿Qué pasa?{enter}Nada, aquí estamos.", { delay: 0 });
    cy.findByRole("button", { name: "Save text" }).click();

    cy.location("pathname").should("match", /^\/texts\/\d+$/);
    cy.findByRole("heading", { name: "Berlín, episodio 1" }).should("be.visible");
    // Line breaks kept (cy.contains would collapse them).
    cy.contains("¿Qué pasa?").invoke("text").should("eq", "¿Qué pasa?\nNada, aquí estamos.");

    cy.findByRole("link", { name: "All texts" }).click();
    cy.findByRole("link", { name: "Berlín, episodio 1" }).should("be.visible");
  });

  it("cleans up pasted subtitles, and undoes it", () => {
    const srt = [
      "1\n00:00:01,000 --> 00:00:03,000\n<i>Hoy no ha venido</i>",
      "2\n00:00:03,000 --> 00:00:05,000\n{\\an8}nadie a la tienda.",
      "3\n00:00:06,000 --> 00:00:07,000\n- ¿Nadie?\n- Nadie.",
    ].join("\n\n");
    const script = "Hoy no ha venido nadie a la tienda.\n- ¿Nadie?\n- Nadie.";
    const textBox = () => cy.findByRole("textbox", { name: /^Text/ });

    cy.visit("/texts/new");
    cy.findByRole("textbox", { name: "Title" }).type("La tienda");
    textBox().type("Sin subtítulos.", { delay: 0 });
    cy.findByRole("button", { name: "Clean up subtitles" }).should("not.exist");
    textBox().clear().type(srt, { delay: 0, parseSpecialCharSequences: false });

    cy.findByRole("button", { name: "Clean up subtitles" }).click();
    textBox().should("have.value", script);
    // Not the app's live region, the other status on the page.
    cy.contains("[role=status]", `Cleaned up: ${srt.length} → ${script.length} characters.`).should("be.visible");

    cy.findByRole("button", { name: "Undo" }).click();
    textBox().should("have.value", srt);
    cy.findByRole("button", { name: "Clean up subtitles" }).click();
    // After an edit, Undo would throw the edit away: it goes.
    textBox().type(" Fin.", { delay: 0 });
    cy.findByRole("button", { name: "Undo" }).should("not.exist");

    cy.findByRole("button", { name: "Save text" }).click();
    cy.location("pathname").should("match", /^\/texts\/\d+$/);
    cy.contains("Hoy no ha venido").invoke("text").should("eq", `${script} Fin.`);
  });

  it("refuses an empty text", () => {
    cy.visit("/texts/new");
    cy.findByRole("button", { name: "Save text" }).click();
    cy.findByText("Paste or type a text").should("be.visible");
    cy.location("pathname").should("eq", "/texts/new");
  });

  it("editing one text never changes another", () => {
    seedText("Text A", "Contenido de A").then((idA) => {
      seedText("Text B", "Contenido de B").then((idB) => {
        cy.visit("/texts");
        // Open A, back to the list, then edit B.
        cy.findByRole("link", { name: "Text A" }).click();
        cy.contains("Contenido de A").should("be.visible");
        cy.go("back");
        cy.findByRole("link", { name: 'Edit "Text B"' }).click();
        cy.location("pathname").should("eq", `/texts/${idB}/edit`);

        cy.findByRole("textbox", { name: "Title" }).should("have.value", "Text B").clear().type("Text B, edited");
        cy.findByRole("textbox", { name: /^Text/ }).should("have.value", "Contenido de B").clear().type("Nuevo B");
        cy.findByRole("button", { name: "Save changes" }).click();

        cy.location("pathname").should("eq", `/texts/${idB}`);
        cy.findByRole("heading", { name: "Text B, edited" }).should("be.visible");
        cy.contains("Nuevo B").should("be.visible");

        cy.request(`/api/texts/${idA}`).its("body").should("include", { title: "Text A", body: "Contenido de A" });
      });
    });
  });

  it("deletes a text only after confirming", () => {
    seedText("Keep me", "uno");
    seedText("Delete me", "dos");
    cy.visit("/texts");

    cy.findByRole("button", { name: 'Delete "Delete me"' }).click();
    cy.findByRole("dialog").within(() => {
      cy.findByText('Delete "Delete me"? Saved words stay in your vocabulary.').should("be.visible");
      cy.findByRole("button", { name: "Cancel" }).click();
    });
    cy.findByRole("link", { name: "Delete me" }).should("be.visible");

    cy.findByRole("button", { name: 'Delete "Delete me"' }).click();
    cy.findByRole("dialog").findByRole("button", { name: "Delete" }).click();
    cy.findByRole("link", { name: "Delete me" }).should("not.exist");
    cy.findByRole("link", { name: "Keep me" }).should("be.visible");
  });

  it("asks before leaving the edit page with unsaved changes", () => {
    seedText("Draft", "Primera versión").then((id) => {
      cy.visit(`/texts/${id}/edit`);
      cy.findByRole("textbox", { name: /^Text/ }).should("have.value", "Primera versión").type(" y más");

      cy.findByRole("navigation", { name: "Main" }).findByRole("link", { name: "Texts" }).click();
      cy.findByRole("dialog", { name: "Discard your changes?" }).findByRole("button", { name: "Keep editing" }).click();
      cy.location("pathname").should("eq", `/texts/${id}/edit`);
      cy.findByRole("textbox", { name: /^Text/ }).should("have.value", "Primera versión y más");

      cy.findByRole("button", { name: "Cancel" }).click();
      cy.findByRole("dialog", { name: "Discard your changes?" }).findByRole("button", { name: "Discard" }).click();
      cy.location("pathname").should("eq", `/texts/${id}`);
      cy.contains("Primera versión").should("be.visible");
      cy.contains("y más").should("not.exist");
    });
  });

  it("lists only the study language's texts", () => {
    seedText("Spanish text", "Hola");
    seedText("English text", "Hello", "en");
    cy.visit("/texts");
    cy.findByRole("link", { name: "Spanish text" }).should("be.visible");
    cy.findByRole("link", { name: "English text" }).should("not.exist");

    cy.chooseLanguage("English");
    cy.findByRole("link", { name: "English text" }).should("be.visible");
    cy.findByRole("link", { name: "Spanish text" }).should("not.exist");
  });

  it("has no Texts page where the server has texts off", () => {
    cy.intercept("GET", "/api/auth/config", (request) => {
      request.continue((response) => {
        response.body.texts = false;
      });
    });
    cy.visit("/texts");
    cy.findByRole("heading", { name: "This page doesn't exist" }).should("be.visible");

    cy.visit("/words/search");
    cy.findByRole("navigation", { name: "Main" }).findByRole("link", { name: "Games" }).should("be.visible");
    cy.findByRole("navigation", { name: "Main" }).findByRole("link", { name: "Texts" }).should("not.exist");
  });
});

/** A word of the text on the reading page, by its exact text. */
function textWord(word: string) {
  return cy.contains("[data-start]", new RegExp(`^${word}$`));
}

function panel() {
  return cy.findByRole("dialog", { name: /^Look up in / });
}

describe("Reading a text", () => {
  beforeEach(() => {
    cy.signUp();
  });

  it("looks a clicked word up in the text's language and saves it with its sentence", () => {
    // English as the study language: the panel must still search Spanish, the text's language.
    cy.visit("/words/search");
    cy.chooseLanguage("English");
    const lines = Array.from({ length: 80 }, (_, i) => `Línea número ${i}.`);
    const body = [...lines.slice(0, 60), "Mi gato duerme mucho.", ...lines.slice(60)].join("\n");
    seedText("Gatos", body).then((id) => cy.visit(`/texts/${id}`));

    // Where the page is once Cypress has scrolled to the word and clicked it: what the user sees.
    textWord("gato").click();
    panel().should("be.visible");
    cy.window().then((win) => {
      const scrolled = win.scrollY;
      expect(scrolled, "the word is far down the page").to.be.greaterThan(200);

      panel().within(() => {
        cy.findByRole("heading", { name: "Look up in Spanish" }).should("be.visible");
        cy.findByRole("textbox", { name: "Search a word" }).should("have.value", "gato");
        cy.findByRole("heading", { name: "gato" }).should("be.visible");
        cy.findByText("Mi gato duerme mucho.").should("be.visible");
        cy.findByRole("checkbox", { name: "Add this sentence as an example" }).should("be.checked");
        cy.findAllByRole("button", { name: "Save to vocabulary" }).first().click();
      });
      cy.findByText('"gato" saved to vocabulary').should("be.visible");

      panel().findByRole("button", { name: "Close" }).click();
      panel().should("not.exist");
      cy.window().its("scrollY").should("be.closeTo", scrolled, 1);
      textWord("gato").should("be.visible");
    });

    cy.request("/api/words/vocabulary?language=es").then(({ body: page }) => {
      expect(page.items.map((w: { name: string }) => w.name)).to.deep.eq(["gato"]);
      expect(page.items[0].examples[0]).to.include({ text: "Mi gato duerme mucho." });
    });
  });

  it("searches an edited word, and saves it without the sentence when unticked", () => {
    seedText("Gatos", "Los gatos viven aquí.").then((id) => cy.visit(`/texts/${id}`));

    textWord("gatos").click();
    panel().within(() => {
      // Not in the mock dictionary as it's written in the text: trim it to the dictionary form.
      cy.findByText(`"gatos" isn't in the mock dictionary`).should("be.visible");
      cy.findByRole("textbox", { name: "Search a word" }).clear().type("gato{enter}");
      cy.findByRole("heading", { name: "gato" }).should("be.visible");
      cy.findByRole("checkbox", { name: "Add this sentence as an example" }).uncheck();
      cy.findAllByRole("button", { name: "Save to vocabulary" }).first().click();
    });
    cy.findByText('"gato" saved to vocabulary').should("be.visible");

    cy.request("/api/words/vocabulary?language=es").then(({ body: page }) => {
      const texts = page.items[0].examples.map((e: { text: string }) => e.text);
      expect(texts).not.to.include("Los gatos viven aquí.");
    });
  });

  it("marks saved words, marks a word once it's saved, and remembers the marks turned off", () => {
    const casa = { uuid: "e2e-casa", name: "casa", language: "es", fl: "noun", defs: ["house"] };
    cy.request("POST", "/api/words/save", casa);
    seedText("Casa", "Mi Casa y mi gato.").then((id) => cy.visit(`/texts/${id}`));

    // Saved in another case: still marked, and a screen reader hears it.
    textWord("Casa").should("have.attr", "data-saved");
    textWord("Casa").should("not.have.css", "box-shadow", "none");
    textWord("Casa")
      .invoke("attr", "aria-describedby")
      .then((id) => cy.get(`[id="${id}"]`).should("have.text", "In your vocabulary"));
    textWord("gato").should("not.have.attr", "data-saved");

    textWord("gato").click();
    panel().findAllByRole("button", { name: "Save to vocabulary" }).first().click();
    cy.findByText('"gato" saved to vocabulary').should("be.visible");
    panel().findByRole("button", { name: "Close" }).click();
    textWord("gato").should("have.attr", "data-saved");

    cy.findByRole("switch", { name: "Mark saved words" }).should("be.checked").click();
    textWord("Casa").should("have.css", "box-shadow", "none");
    cy.reload();
    cy.findByRole("switch", { name: "Mark saved words" }).should("not.be.checked");
    textWord("Casa").should("have.css", "box-shadow", "none");
  });

  it("moves between words with the arrow keys and looks one up with Enter", () => {
    seedText("Teclado", "¿Qué pasa, gato? Nada.").then((id) => cy.visit(`/texts/${id}`));

    // One Tab stop for the whole text: the first word.
    cy.get('[data-start][tabindex="0"]').should("have.length", 1).and("have.text", "Qué").focus();
    cy.focused().trigger("keydown", { key: "ArrowRight" });
    cy.focused().should("have.text", "pasa").trigger("keydown", { key: "ArrowRight" });
    cy.focused().should("have.text", "gato").trigger("keydown", { key: "ArrowLeft" });
    cy.focused().should("have.text", "pasa").trigger("keydown", { key: "ArrowRight" });
    cy.focused().should("have.text", "gato").trigger("keydown", { key: "Enter" });

    panel().findByRole("textbox", { name: "Search a word" }).should("have.value", "gato");
    panel().findByText("¿Qué pasa, gato?").should("be.visible");
    // The Tab stop followed the arrow keys.
    cy.get('[data-start][tabindex="0"]').should("have.length", 1).and("have.text", "gato");
  });
});

