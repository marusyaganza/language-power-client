// Loaded before every spec.
import { configure } from "@testing-library/cypress";
import "@testing-library/cypress/add-commands";
import "./commands";
import "./ime";
import "./a11y";

// The live region repeats each toast's text for screen readers (src/shared/lib/announce.ts). `findByText`
// looks for what is on screen, so it skips the region; tests that check it get it by id.
configure({ defaultIgnore: "script, style, #app-live-region" });

// The pages wait for Google Fonts' stylesheet before they count as loaded, and it can take half a minute
// to come through Cypress's proxy. The tests don't look at fonts: an empty one keeps them off the network.
beforeEach(() => {
  cy.intercept("GET", "https://fonts.googleapis.com/**", { headers: { "content-type": "text/css" }, body: "" });
});
