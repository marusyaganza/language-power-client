// A demo account can expire while its tab stays open. The app then sends the user to log in, and the
// login page offers "Sign up again". The new account must start clean in the same tab: search results
// are kept for the whole visit, so without clearing they'd show the old account's words as saved.
// `gato` is a mock Spanish entry; Spanish is the default study language.
import { PASSWORD, uniqueEmail } from "../support/commands";

describe("a new account after the session ends", () => {
  it("doesn't see the previous account's saved words", () => {
    cy.signUp();
    cy.visit("/words/search");
    cy.findByRole("textbox", { name: "Search a word" }).type("gato{enter}");
    cy.findAllByRole("button", { name: "Save to vocabulary" }).first().click();
    cy.findAllByRole("button", { name: "Already saved" }).should("have.length", 1);

    // The session ends without a reload: the next request gets a 401 and the app sends the user to log in.
    cy.clearCookies();
    cy.findByRole("banner").findByRole("link", { name: "Vocabulary" }).click();
    cy.location("pathname").should("eq", "/login");

    // A new account, in the same tab: no page load, so the cache would survive.
    cy.findByRole("link", { name: "Sign up" }).click();
    cy.findByLabelText(/^email/i).type(uniqueEmail());
    cy.findByLabelText(/^password/i).type(PASSWORD);
    cy.findByRole("button", { name: "Sign up" }).click();
    cy.location("pathname").should("eq", "/words/search");

    cy.intercept("POST", "/api/words/search").as("search");
    cy.findByRole("textbox", { name: "Search a word" }).type("gato{enter}");
    // Searched again for this account, not shown from the previous one's results.
    cy.wait("@search");
    cy.findByRole("heading", { name: "gato" }).should("be.visible");
    cy.findAllByRole("button", { name: "Already saved" }).should("not.exist");
  });
});
