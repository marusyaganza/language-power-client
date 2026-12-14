// Loaded before every spec.
import "@testing-library/cypress/add-commands";
import "./commands";
import "./ime";
import "./a11y";

// The pages wait for Google Fonts' stylesheet before they count as loaded, and it can take half a minute
// to come through Cypress's proxy. The tests don't look at fonts: an empty one keeps them off the network.
beforeEach(() => {
  cy.intercept("GET", "https://fonts.googleapis.com/**", { headers: { "content-type": "text/css" }, body: "" });
});
