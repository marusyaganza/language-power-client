// The main path through the app: sign up, search, save, see the word in the vocabulary.
// Spanish is the default study language; `gato` is one of the mock dictionary's Spanish entries.
import { PASSWORD, uniqueEmail } from "../support/commands";

describe("smoke", () => {
  it("sends a logged-out visitor to log in", () => {
    cy.visit("/words/vocabulary");
    cy.location("pathname").should("eq", "/login");
  });

  it("signs up through the form and lands on search", () => {
    cy.visit("/signup");
    // Anchored: the field's label ends with a required asterisk, and the show-password toggle mentions "password".
    cy.findByLabelText(/^email/i).type(uniqueEmail());
    cy.findByLabelText(/^password/i).type(PASSWORD);
    cy.findByRole("button", { name: "Sign up" }).click();

    cy.location("pathname").should("eq", "/words/search");
    cy.findByRole("textbox", { name: "Search a word" }).should("be.visible");
  });

  it("searches a word, saves it and finds it in the vocabulary", () => {
    cy.signUp();
    cy.visit("/words/search");

    cy.findByRole("textbox", { name: "Search a word" }).type("gato{enter}");
    cy.location("search").should("contain", "query=gato");
    cy.findByRole("heading", { name: "gato" }).should("be.visible");

    cy.findAllByRole("button", { name: "Save to vocabulary" }).first().click();
    cy.findByText('"gato" saved to vocabulary').should("be.visible");

    cy.visit("/words/vocabulary");
    cy.findByRole("heading", { name: "gato" }).should("be.visible");
  });
});
