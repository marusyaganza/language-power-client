// Korean in the study-language selector: offered only where the server enables it, and remembered per
// user on the device. Spanish is the default study language.
import { PASSWORD } from "../support/commands";

const KOREAN = "Korean (beta)";

function languageSelect() {
  return cy.findByRole("banner").findByLabelText("Study language");
}

/**
 * The server's config with other languages enabled, for the page loads after it. The whole body is
 * stubbed: changing it in `req.continue` merges arrays by index, which keeps items past the new end.
 */
function enableLanguages(languages: string[]) {
  cy.request("/api/auth/config").then(({ body }) => {
    cy.intercept("GET", "/api/auth/config", { body: { ...body, languages } });
  });
}

describe("Korean as a study language", () => {
  it("is offered as a beta, and stays chosen after a reload", () => {
    cy.signUp();
    cy.visit("/words/search");
    languageSelect().should("have.value", "Spanish");

    cy.chooseLanguage(KOREAN);
    cy.reload();

    languageSelect().should("have.value", KOREAN);
    cy.findByRole("heading", { name: "Search the Korean dictionary" }).should("be.visible");
  });

  it("isn't offered where the server leaves it out, and comes back if it was chosen before", () => {
    cy.signUp();
    cy.visit("/words/search");
    cy.chooseLanguage(KOREAN);

    enableLanguages(["en", "es"]);
    cy.reload();
    languageSelect().should("have.value", "Spanish").click();
    cy.findByRole("option", { name: "English" }).should("be.visible"); // the list is open
    cy.findByRole("option", { name: /Korean/ }).should("not.exist");

    // Falling back to Spanish didn't overwrite the saved choice.
    enableLanguages(["en", "es", "ko"]);
    cy.reload();
    languageSelect().should("have.value", KOREAN);
  });

  it("is remembered per user: another user on the same device doesn't get it", () => {
    cy.signUp().then((firstUser) => {
      cy.visit("/words/search");
      cy.chooseLanguage(KOREAN);

      cy.signUp(); // replaces the session cookie; the browser's storage stays
      cy.visit("/words/search");
      languageSelect().should("have.value", "Spanish");

      cy.request("POST", "/api/auth/login", { email: firstUser, password: PASSWORD });
      cy.visit("/words/search");
      languageSelect().should("have.value", KOREAN);
    });
  });
});
