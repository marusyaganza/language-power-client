// Korean search. Korean text is typed with an input method: a syllable is "composed" from several key
// presses, and Enter while one is still open only finishes it. The search form must not submit then.
// Mock dictionary entries used here: 가게, 조용하다, 눈이 높다 (an idiom: the dictionary writes it 눈(이) 높다).

function searchFor(query: string) {
  cy.visit("/words/search", { qs: { query } });
}

describe("Korean search", () => {
  beforeEach(() => {
    cy.signUp();
    cy.visit("/words/search");
    cy.chooseLanguage("Korean (beta)");
  });

  it("doesn't search on the Enter that finishes a syllable, and searches the whole word after it", () => {
    cy.intercept("POST", "/api/words/search").as("search");
    cy.findByRole("textbox", { name: "Search a word" }).focus();
    cy.imeType("가", "게");
    cy.pressEnter();

    // Nothing to wait for when nothing should happen: give a wrong submit time to show up.
    cy.wait(500);
    cy.get("@search.all").should("have.length", 0);
    cy.location("search").should("not.contain", "query=");

    cy.imeCommit("게");
    cy.pressEnter();

    cy.wait("@search").its("request.body").should("deep.equal", { query: "가게", language: "ko" });
    cy.location("search").should("contain", `query=${encodeURIComponent("가게")}`);
    cy.findByRole("heading", { name: "가게" }).should("be.visible");
    cy.get("@search.all").should("have.length", 1);
  });

  it("shows a Korean entry the way its dictionary writes it", () => {
    searchFor("가게");

    cy.findByRole("heading", { name: "가게" }).should("be.visible");
    // Korean pronunciation is Hangul between brackets, not a phonetic transcription between slashes.
    cy.findByText("[가ː게]").should("be.visible");
    cy.findByText("shop; store").should("be.visible");
    cy.findByText("우리 집 앞에 작은 가게가 있어요.").should("be.visible");
    // In mock mode the entries are made up, so they get a label instead of a credit.
    cy.findByText("Mock dictionary").should("be.visible");
  });

  it("credits the Korean Learners' Dictionary, not Merriam-Webster, outside mock mode", () => {
    // Only the client's half: the server stays in mock mode, the page is told it isn't.
    cy.intercept("GET", "/api/auth/config", (req) => {
      req.continue((res) => {
        res.body = { ...res.body, use_mocks: false };
      });
    });
    searchFor("가게");

    cy.findByRole("link", { name: "Korean Learners' Dictionary (한국어기초사전)" })
      .should("have.attr", "href", "https://krdict.korean.go.kr");
    cy.findByRole("link", { name: "CC BY-SA 2.0 KR" })
      .should("have.attr", "href", "https://creativecommons.org/licenses/by-sa/2.0/kr/");
    cy.findAllByAltText("Merriam-Webster").should("not.exist");
    cy.findByText("Mock dictionary").should("not.exist");
  });

  it("offers the mock dictionary's words for an unknown query, and searches the one picked", () => {
    searchFor("없는말");

    cy.findByText(`"없는말" isn't in the mock dictionary`).should("be.visible");
    // Picked with the keyboard: each word is a button, so it takes focus and Enter runs it.
    cy.findByRole("button", { name: "조용하다" }).focus().should("be.focused");
    cy.pressEnter();

    cy.location("search").should("contain", `query=${encodeURIComponent("조용하다")}`);
    cy.findByRole("heading", { name: "조용하다" }).should("be.visible");
    cy.findByText("quiet; calm").should("be.visible");
  });

  it("finds and saves a multi-word expression", () => {
    searchFor("눈이 높다");

    cy.findByRole("heading", { name: "눈이 높다" }).should("be.visible");
    cy.findByText("have high standards").should("be.visible");
    cy.findAllByRole("button", { name: "Save to vocabulary" }).first().click();
    cy.findByText('"눈이 높다" saved to vocabulary').should("be.visible");
  });
});
