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

Cypress.Commands.add("signUp", signUp);

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Cypress declares its commands on this namespace
  namespace Cypress {
    interface Chainable {
      signUp: typeof signUp;
    }
  }
}
