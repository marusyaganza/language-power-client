// Custom commands. Each test makes its own user, so tests never share data and need no database reset.

export const PASSWORD = "e2e-Password-1";

/** An address no other test run uses. */
export function uniqueEmail(): string {
  return `e2e-${Date.now()}-${Cypress._.random(1e6)}@example.com`;
}

/** Signs a new user up through the API; the session cookie it sets logs the browser in. Yields the email. */
function signUp(): Cypress.Chainable<string> {
  const email = uniqueEmail();
  return cy
    .request("POST", "/api/auth/signup", { email, password: PASSWORD })
    .its("status")
    .should("eq", 201)
    .then(() => email);
}

/**
 * Picks the study language in the header's selector, by its label there ("Korean (beta)"). Through the
 * UI rather than localStorage, whose format is the app's own business.
 */
function chooseLanguage(label: string) {
  // By label, within the header: Mantine's Select input has no textbox role, and its open option list
  // (rendered elsewhere in the page) carries the same label.
  cy.findByRole("banner").findByLabelText("Study language").click();
  cy.findByRole("option", { name: label }).click();
  cy.findByRole("banner").findByLabelText("Study language").should("have.value", label);
}

/**
 * Saves each query's first dictionary entry for the logged-in user, through the API: search, then save
 * the result as it came back, as the search page does. Each query must be a mock dictionary entry.
 */
function seedWords(language: string, queries: string[]) {
  for (const query of queries) {
    cy.request("POST", "/api/words/search", { query, language }).then(({ body }) => {
      expect(body.words, `mock dictionary entry for "${query}"`).to.have.length.greaterThan(0);
      cy.request("POST", "/api/words/save", body.words[0]).its("status").should("eq", 201);
    });
  }
}

Cypress.Commands.add("signUp", signUp);
Cypress.Commands.add("chooseLanguage", chooseLanguage);
Cypress.Commands.add("seedWords", seedWords);

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Cypress declares its commands on this namespace
  namespace Cypress {
    interface Chainable {
      signUp: typeof signUp;
      chooseLanguage: typeof chooseLanguage;
      seedWords: typeof seedWords;
    }
  }
}
