// A failed dictionary search is never retried on its own: a search whose response is lost, or that the
// API fails to finish, still uses up a demo search, and a retry repeats a slow or failing dictionary call.
// The user gets a "Try again" button instead, and only when trying again can help.

describe("a failed search", () => {
  beforeEach(() => {
    cy.signUp();
    cy.visit("/words/search");
  });

  it("isn't retried on its own, and searches once more on Try again", () => {
    // The dictionary is down for the first request, back for the next.
    let attempts = 0;
    cy.intercept("POST", "/api/words/search", (req) => {
      attempts += 1;
      if (attempts === 1) req.reply({ statusCode: 503, body: { detail: "Dictionary is unavailable, try again later" } });
      else req.continue();
    }).as("search");

    cy.findByRole("textbox", { name: "Search a word" }).type("gato{enter}");
    cy.wait("@search");
    cy.findByText("Dictionary is unavailable, try again later").should("be.visible");

    // The app's default would retry twice, 1 s and 2 s apart: wait past both.
    cy.wait(3500);
    cy.get("@search.all").should("have.length", 1);

    cy.findByRole("button", { name: "Try again" }).click();
    cy.wait("@search");
    cy.findByRole("heading", { name: "gato" }).should("be.visible");
    cy.get("@search.all").should("have.length", 2);
  });

  it("offers no Try again when the answer wouldn't change", () => {
    cy.intercept("POST", "/api/words/search", {
      statusCode: 429,
      body: { detail: "You've used your 10 Spanish searches in this demo" },
    }).as("search");

    cy.findByRole("textbox", { name: "Search a word" }).type("gato{enter}");
    cy.wait("@search");
    cy.findByText("Search limit reached").should("be.visible");
    cy.findByRole("button", { name: "Try again" }).should("not.exist");
  });
});
