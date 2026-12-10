// Switching the study language on the search page must not search again: every dictionary search uses
// up a demo search, and a word typed for one language rarely means anything in another. The query and the
// language it was searched in are both in the URL; the page searches only when they match.
// `gato` is a mock Spanish entry; it isn't in the English mock dictionary, which still answers (with its
// list of mock words), so the English search is one request either way.

describe("search after a language switch", () => {
  beforeEach(() => {
    cy.signUp();
    cy.intercept("POST", "/api/words/search").as("search");
    // Spanish is the default study language.
    cy.visit("/words/search");
    cy.findByRole("textbox", { name: "Search a word" }).type("gato{enter}");
    cy.wait("@search").its("request.body").should("deep.equal", { query: "gato", language: "es" });
    cy.location("search").should("contain", "language=es");
    cy.findByRole("heading", { name: "gato" }).should("be.visible");
  });

  it("keeps the text, doesn't search, and searches the new language on Enter", () => {
    cy.chooseLanguage("English");

    // Nothing to wait for when nothing should happen: give a wrong search time to show up.
    cy.wait(500);
    cy.get("@search.all").should("have.length", 1);
    cy.findByRole("textbox", { name: "Search a word" }).should("have.value", "gato");
    cy.findByText('To look up "gato" in English, use the search button above.').should("be.visible");
    cy.findByRole("heading", { name: "gato" }).should("not.exist");

    cy.findByRole("textbox", { name: "Search a word" }).type("{enter}");

    cy.wait("@search").its("request.body").should("deep.equal", { query: "gato", language: "en" });
    cy.location("search").should("contain", "language=en");
    cy.get("@search.all").should("have.length", 2);
  });

  it("shows the earlier result again, without a request, after switching back", () => {
    cy.chooseLanguage("English");
    cy.findByText('To look up "gato" in English, use the search button above.').should("be.visible");
    cy.chooseLanguage("Spanish");

    cy.findByRole("heading", { name: "gato" }).should("be.visible");
    cy.wait(500);
    cy.get("@search.all").should("have.length", 1);
  });

  it("doesn't search when Back leads to a search made in another language", () => {
    cy.chooseLanguage("English");
    cy.findByRole("textbox", { name: "Search a word" }).type("{enter}");
    cy.wait("@search");

    // Back to the Spanish search, while English is still the study language.
    cy.go("back");
    cy.location("search").should("contain", "language=es");
    cy.findByText('To look up "gato" in English, use the search button above.').should("be.visible");
    cy.wait(500);
    cy.get("@search.all").should("have.length", 2);
  });
});
