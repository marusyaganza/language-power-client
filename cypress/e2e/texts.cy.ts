// Texts: save, list, edit and delete (texts-1-mvp X2). Needs an API with TEXTS_ENABLED on.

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
