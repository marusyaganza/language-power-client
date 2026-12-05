// Korean in the games. Type the Word needs one saved word; with exactly one, its only question is known.
// Grading (the server's games/scoring.py) compares letters, not syllables: Hangul is decomposed first,
// so 조영하다 for 조용하다 is one letter off (Almost), and composed and decomposed text are equal.

/** Starts Type the Word in review mode, which plays any saved word, due or not. */
function startTypeTheWord() {
  cy.visit("/games", { qs: { mode: "review" } });
  cy.chooseLanguage("Korean (beta)");
  cy.findByRole("link", { name: /Type the Word/ }).click();
  cy.findByRole("textbox", { name: "Your answer" }).should("be.focused");
}

function answerInput() {
  return cy.findByRole("textbox", { name: "Your answer" });
}

describe("Korean games", () => {
  beforeEach(() => {
    cy.signUp();
    cy.intercept("POST", "/api/games/sessions/*/answers").as("answer");
  });

  it("doesn't check the answer on the Enter that finishes a syllable", () => {
    cy.seedWords("ko", ["가게"]);
    startTypeTheWord();
    cy.findByText(/shop; store/).should("be.visible"); // shown as "🌟 shop; store"

    cy.imeType("가", "게");
    cy.pressEnter();

    cy.wait(500);
    cy.get("@answer.all").should("have.length", 0);
    cy.findByRole("button", { name: "Check" }).should("be.visible");

    cy.imeCommit("게");
    cy.pressEnter();

    cy.wait("@answer").its("request.body.answer").should("eq", "가게");
    answerInput().should("have.attr", "data-grade", "correct");
    cy.findByText("Correct").should("be.visible");
    cy.get("@answer.all").should("have.length", 1);

    // Focus moves to Continue, so the next Enter goes on: here, to the end of the one-word session.
    cy.findByRole("button", { name: "Continue" }).should("be.focused");
    cy.pressEnter();
    cy.findByRole("heading", { name: "Training complete" }).should("be.visible");
  });

  it("grades a one-letter typo in a syllable as almost right", () => {
    cy.seedWords("ko", ["조용하다"]);
    startTypeTheWord();

    cy.imeType("조영하다");
    cy.findByRole("button", { name: "Check" }).click();

    answerInput().should("have.attr", "data-grade", "close");
    cy.findByText("Almost").should("be.visible");
    // The expected answer is shown after a near-miss.
    cy.findByText("조용하다").should("be.visible");
  });

  it("accepts an answer typed as separate letters (decomposed Hangul)", () => {
    cy.seedWords("ko", ["가게"]);
    startTypeTheWord();

    // What some keyboards (e.g. macOS's) can produce: the same word, as its letters ᄀ ᅡ ᄀ ᅦ.
    const decomposed = "가게".normalize("NFD");
    expect(decomposed).to.have.length(4);
    cy.imeType(decomposed);
    cy.findByRole("button", { name: "Check" }).click();

    // Sent as typed: the browser didn't recompose it, so it's the server that matched it.
    cy.wait("@answer").its("request.body.answer").should("have.length", 4);
    answerInput().should("have.attr", "data-grade", "correct");
  });

  it("doesn't offer Noun Gender, which is for Spanish only", () => {
    cy.seedWords("ko", ["가게"]);
    cy.visit("/games", { qs: { mode: "review" } });
    cy.chooseLanguage("Korean (beta)");

    cy.findByText("Type the Word").should("be.visible");
    cy.findByText("Noun Gender").should("not.exist");
  });
});
