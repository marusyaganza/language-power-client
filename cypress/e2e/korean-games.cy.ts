// Korean in the games. Type the Word needs one saved word; with exactly one, its only question is known.
// Grading (the server's games/scoring.py) compares letters, not syllables: Hangul is decomposed first,
// so 조영하다 for 조용하다 is one letter off (Almost), and composed and decomposed text are equal.

/** The games list for Korean, in review mode, which plays any saved word, due or not. */
function visitGames() {
  cy.visit("/games", { qs: { mode: "review" } });
  cy.chooseLanguage("Korean (beta)");
}

function startTypeTheWord() {
  visitGames();
  cy.findByRole("link", { name: /Type the Word/ }).click();
  answerInput().should("be.focused");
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
    visitGames();

    cy.findByText("Type the Word").should("be.visible");
    cy.findByText("Noun Gender").should("not.exist");
  });
});

// Every mock entry, with its first definition: what Pick the Meaning offers and Pick the Word shows first.
const MEANINGS: Record<string, string> = {
  가게: "shop; store",
  가다: "go",
  아마: "probably; maybe",
  조용하다: "quiet; calm",
  "눈이 높다": "have high standards",
};
const WORDS = Object.keys(MEANINGS);

describe("Korean option games", () => {
  beforeEach(() => {
    cy.signUp();
    cy.seedWords("ko", WORDS);
    visitGames();
  });

  /**
   * Plays a whole session, answering every question right. Questions and options come shuffled, so `pick`
   * reads the question and picks its answer. Yields nothing; ends on the result screen.
   */
  function playAll(pick: () => void) {
    for (let question = 1; question <= WORDS.length; question++) {
      cy.findByRole("progressbar", { name: `Question ${question} of ${WORDS.length}` }).should("exist");
      pick();
      cy.findByRole("button", { name: "Check" }).click();
      cy.findByText("Correct").should("be.visible");
      cy.findByRole("button", { name: "Continue" }).click();
    }
    cy.findByRole("heading", { name: "Training complete" }).should("be.visible");
    cy.findByText("100%").should("be.visible");
    cy.findByText(`Score · ${WORDS.length} words`).should("be.visible");
  }

  it("plays Pick the Meaning from a Korean word to its English definition", () => {
    cy.findByRole("link", { name: /Pick the Meaning/ }).click();

    playAll(() => {
      cy.findByRole("group", { name: /^Definitions of / }).within(() => {
        cy.findByText(/^Definitions of /).then(($legend) => {
          const word = $legend.text().replace("Definitions of ", "");
          cy.findByText(MEANINGS[word]).click();
        });
      });
    });
  });

  it("plays Pick the Word from English definitions to a Korean word", () => {
    cy.findByRole("link", { name: /Pick the Word/ }).click();

    playAll(() => {
      cy.findAllByText(/^🌟 /).first().then(($definition) => {
        const definition = $definition.text().replace("🌟 ", "");
        const word = WORDS.find((name) => MEANINGS[name] === definition);
        expect(word, `the word for "${definition}"`).to.be.a("string");
        cy.findByRole("group", { name: "Words" }).findByText(word!).click();
      });
    });
  });
});

describe("Korean Listen & Type", () => {
  it("unlocks once a word has generated audio, plays it and grades the typed word", () => {
    cy.signUp();
    cy.seedWords("ko", ["가게"]);

    // Korean dictionary entries come without audio.
    visitGames();
    cy.findByText("Add audio to 1 more word to unlock").should("be.visible");
    cy.findByRole("link", { name: /Listen & Type/ }).should("not.exist");

    cy.visit("/words/vocabulary");
    cy.findByRole("button", { name: "Edit word" }).click();
    cy.findByRole("button", { name: "Generate audio" }).click();
    cy.findByText("New audio: kept when you save.").should("be.visible");
    cy.intercept("PATCH", "/api/words/*").as("update");
    cy.findByRole("button", { name: "Save" }).click();
    cy.wait("@update").then(({ response }) => {
      expect(response?.statusCode).to.eq(200);
      // The server stored the file and serves it.
      cy.request(response?.body.audio_url).its("headers.content-type").should("contain", "audio/");
    });
    cy.findByRole("dialog").should("not.exist");

    // Before the game opens: it plays the word on its own, and the browser keeps the file for the button.
    cy.intercept("GET", "**/media/**").as("audio");
    cy.visit("/games", { qs: { mode: "review" } });
    cy.findByRole("link", { name: /Listen & Type/ }).click();
    cy.wait("@audio");
    cy.findByRole("button", { name: "Play the word" }).should("be.visible");

    answerInput().focus();
    cy.imeType("가게");
    cy.findByRole("button", { name: "Check" }).click();
    answerInput().should("have.attr", "data-grade", "correct");
    cy.findByText(/shop; store/).should("be.visible");
  });
});
