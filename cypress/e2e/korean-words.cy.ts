// Korean words in the vocabulary and the new-word form.
// Mock dictionary entries used here: 가게, 가다, 아마, 조용하다, 눈이 높다.

const ALL_ENTRIES = ["가게", "가다", "아마", "조용하다", "눈이 높다"];

describe("Korean vocabulary", () => {
  beforeEach(() => {
    cy.signUp();
    cy.seedWords("ko", ALL_ENTRIES);
    cy.visit("/words/vocabulary");
    cy.chooseLanguage("Korean (beta)");
  });

  it("lists the saved Korean words with the dictionary's label", () => {
    cy.findByText("5 saved words, ready for practice.").should("be.visible");
    for (const name of ["가게", "가다", "아마", "조용하다", "눈이 높다"]) {
      cy.findByRole("heading", { name }).should("exist");
    }
    // The license asks for a credit wherever the entries are shown; mock mode shows its label instead.
    cy.findByText("Mock dictionary").should("be.visible");
  });

  it("searches the vocabulary in Hangul, and keeps the search through a reload", () => {
    cy.findByRole("textbox", { name: "Search your vocabulary" }).focus();
    cy.imeType("가게");

    cy.location("search").should("contain", `q=${encodeURIComponent("가게")}`);
    cy.findByRole("heading", { name: "가게" }).should("be.visible");
    cy.findByRole("heading", { name: "가다" }).should("not.exist");

    cy.reload();
    cy.findByRole("textbox", { name: "Search your vocabulary" }).should("have.value", "가게");
    cy.findByRole("heading", { name: "가게" }).should("be.visible");
    cy.findByRole("heading", { name: "가다" }).should("not.exist");
  });
});

describe("New Korean word", () => {
  beforeEach(() => {
    cy.signUp();
    cy.visit("/words/new");
  });

  /** The definition fields have no label; each sits next to its "main definition" radio. */
  function firstDefinitionInput() {
    return cy
      .findByRole("radio", { name: "Main definition" })
      .parents(".mantine-Group-root")
      .first()
      .find("input:not([type=radio])");
  }

  it("offers Korean's own parts of speech for Korean only", () => {
    cy.chooseLanguage("Spanish");
    cy.findByLabelText(/^part of speech/i, { selector: "input" }).click();
    cy.findByRole("option", { name: "Verb" }).should("exist"); // the list is open
    cy.findByRole("option", { name: "Particle" }).should("not.exist");
    cy.get("body").type("{esc}");

    cy.chooseLanguage("Korean (beta)");
    cy.findByLabelText(/^part of speech/i, { selector: "input" }).click();
    for (const name of ["Particle", "Grammar pattern", "Proverb"]) {
      cy.findByRole("option", { name }).should("exist");
    }
  });

  it("doesn't save on the Enter that finishes a syllable, and saves the whole word after it", () => {
    cy.chooseLanguage("Korean (beta)");
    cy.intercept("POST", "/api/words/save").as("save");

    cy.findByLabelText(/^part of speech/i, { selector: "input" }).click();
    cy.findByRole("option", { name: "Particle" }).click();
    firstDefinitionInput().type("at, in (where something happens)");

    // Typed last, so the form is otherwise complete: an Enter that slipped through would save.
    cy.findByLabelText(/^word/i, { selector: "input" }).focus();
    cy.imeType("에", "서");
    cy.pressEnter();

    cy.wait(500);
    cy.get("@save.all").should("have.length", 0);
    cy.location("pathname").should("eq", "/words/new");

    cy.imeCommit("서");
    cy.pressEnter();

    cy.wait("@save")
      .its("request.body")
      .should("deep.include", { name: "에서", language: "ko", fl: "particle" });
    cy.location("pathname").should("eq", "/words/vocabulary");
    cy.findByRole("heading", { name: "에서" }).should("be.visible");
    cy.get("@save.all").should("have.length", 1);
  });
});
