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
    cy.findByRole("textbox", { name: "Definition 1" }).type("at, in (where something happens)");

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

describe("Editing a Korean word", () => {
  beforeEach(() => {
    cy.signUp();
    cy.seedWords("ko", ["가게"]);
    cy.visit("/words/vocabulary");
    cy.chooseLanguage("Korean (beta)");
    cy.intercept("PATCH", "/api/words/*").as("update");
    cy.findByRole("button", { name: "Edit word" }).click();
    cy.findByRole("dialog", { name: 'Edit "가게"' }).should("be.visible");
  });

  it("doesn't save on the Enter that finishes a syllable, and saves the whole text after it", () => {
    cy.findByRole("textbox", { name: "Definition 1" }).clear().should("be.focused");
    cy.imeType("작은 가", "게");
    cy.pressEnter();

    cy.wait(500);
    cy.get("@update.all").should("have.length", 0);
    cy.findByRole("dialog", { name: 'Edit "가게"' }).should("be.visible");

    cy.imeCommit("게");
    cy.pressEnter();

    cy.wait("@update").its("request.body.defs").should("deep.equal", ["작은 가게"]);
    cy.findByRole("dialog").should("not.exist");
    cy.findByText("작은 가게").should("be.visible");
    cy.get("@update.all").should("have.length", 1);
  });

  it("doesn't search for images on the Enter that finishes a syllable, and never saves the word from there", () => {
    cy.intercept("GET", "/api/images/search*").as("imageSearch");
    cy.findByRole("button", { name: "Add image" }).click();
    // Opens with the word's English meaning already searched.
    cy.wait("@imageSearch").its("request.query.q").should("eq", "shop");

    cy.findByRole("textbox", { name: "Search for" }).clear().should("be.focused");
    cy.imeType("가", "게");
    cy.pressEnter();

    cy.wait(500);
    cy.get("@imageSearch.all").should("have.length", 1);

    cy.imeCommit("게");
    cy.pressEnter();

    cy.wait("@imageSearch").its("request.query.q").should("eq", "가게");
    cy.findByRole("button", { name: /^Use image 1,/ }).should("exist");
    // The word form is behind the picker: Enter in the search box must not submit it.
    cy.findByRole("dialog", { name: "Find an image" }).should("be.visible");
    cy.get("@imageSearch.all").should("have.length", 2);
    cy.get("@update.all").should("have.length", 0);
  });
});
