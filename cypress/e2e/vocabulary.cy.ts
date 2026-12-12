// The vocabulary list across pages. The API serves 10 words a page, so 11 words make two pages.

/** Words saved straight through the API, not from the dictionary, so seeding spends no searches. */
const NAMES = Array.from({ length: 11 }, (_, i) => `palabra${String(i).padStart(2, "0")}`);

describe("Vocabulary pages", () => {
  beforeEach(() => {
    cy.signUp();
    for (const name of NAMES) {
      cy.request("POST", "/api/words/save", {
        uuid: `e2e-${name}`,
        name,
        language: "es",
        fl: "noun",
        defs: [`definition of ${name}`],
      })
        .its("status")
        .should("eq", 201);
    }
    // By name, so the pages hold a known order: palabra00–09, then palabra10.
    cy.visit("/words/vocabulary?sort=name");
  });

  it("moves between pages with the named previous and next buttons", () => {
    cy.findByRole("heading", { name: "palabra00" }).should("be.visible");
    cy.findByRole("heading", { name: "palabra10" }).should("not.exist");

    cy.findByRole("button", { name: "Next page" }).click();
    cy.location("search").should("contain", "page=2");
    cy.findByRole("heading", { name: "palabra10" }).should("be.visible");
    cy.findByRole("heading", { name: "palabra00" }).should("not.exist");

    cy.findByRole("button", { name: "Previous page" }).click();
    cy.findByRole("heading", { name: "palabra00" }).should("be.visible");
  });
});
