// "Write an example with AI" on the word form, against the API's mock generator (EXAMPLE_GENERATORS on).
// The mock's sentence says how many examples the word already has, so each click gives another one;
// it refuses the word "unwritable".

/** Fills the new-word form's word and first definition: all an example needs. */
function fillNewWord(name: string) {
  cy.visit("/words/new");
  cy.findByLabelText(/^word/i, { selector: "input" }).type(name);
  cy.findByRole("textbox", { name: "Definition 1" }).type("house, home");
}

describe("AI examples", () => {
  beforeEach(() => {
    cy.signUp();
  });

  it("adds an example with its translation, and another on the next click", () => {
    fillNewWord("casa");
    const button = () => cy.findByRole("button", { name: "Write an example with AI for definition 1" });

    button().click();
    cy.findByDisplayValue("Este es el ejemplo 1 de casa.").should("be.visible");
    cy.findByDisplayValue("This is example 1 for casa.").should("be.visible");

    button().should("not.be.disabled").click();
    cy.findByDisplayValue("Este es el ejemplo 2 de casa.").should("be.visible");
    cy.findByDisplayValue("Este es el ejemplo 1 de casa.").should("be.visible");
  });

  it("fills an empty example row instead of adding one", () => {
    fillNewWord("casa");
    cy.findByRole("button", { name: "Add example" }).click();
    cy.findByRole("button", { name: "Write an example with AI for definition 1" }).click();

    cy.findByDisplayValue("Este es el ejemplo 1 de casa.").should("be.visible");
    cy.findAllByPlaceholderText("Example text").should("have.length", 1);
  });

  it("says so when no example could be written, and adds nothing", () => {
    fillNewWord("unwritable");
    cy.findByRole("button", { name: "Write an example with AI for definition 1" }).click();

    cy.findByText(/^Couldn't generate an example/).should("be.visible");
    cy.findAllByPlaceholderText("Example text").should("have.length", 0);
  });

  it("is off until the word and the definition are written", () => {
    cy.visit("/words/new");
    cy.findByRole("button", { name: "Write an example with AI for definition 1" }).should("be.disabled");
  });
});
