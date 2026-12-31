// "Translate with AI" in an example's translation field, against the API's mock generator (EXAMPLE_GENERATORS
// and EXAMPLE_TRANSLATION on). The mock knows "Nos sentamos en un banco del parque.", makes up the rest, says
// a redo is another translation, and refuses the word "unwritable".

const BENCH = "Nos sentamos en un banco del parque.";

/** The new-word form with a word, a definition and one example, in Spanish (the default language). */
function newWordWithExample(name: string, example: string) {
  cy.visit("/words/new");
  cy.findByLabelText(/^word/i, { selector: "input" }).type(name);
  cy.findByRole("textbox", { name: "Definition 1" }).type("bench");
  cy.findByRole("button", { name: "Add example" }).click();
  cy.findByPlaceholderText("Example text").type(example);
}

const translateButton = () => cy.findByRole("button", { name: "Translate example 1 with AI" });
const translationField = () => cy.findByPlaceholderText("Translation (optional)");

describe("AI translation of an example", () => {
  beforeEach(() => {
    cy.signUp();
  });

  it("fills the translation, comes back when it's cleared, and then asks for another", () => {
    cy.intercept("POST", "/api/examples/translate").as("translate");
    newWordWithExample("banco", BENCH);

    translateButton().click();
    cy.wait("@translate").its("request.body").should("deep.include", { name: "banco", text: BENCH, rejected: null });
    translationField().should("have.value", "We sat on a park bench.");
    // Never over a translation: the button is gone while the field has one.
    translateButton().should("not.exist");

    translationField().clear();
    translateButton().click();
    cy.wait("@translate").its("request.body.rejected").should("eq", "We sat on a park bench.");
    translationField().should("have.value", "Another translation of the example (mock).");

    // Saved with the translation, still editable before that.
    translationField().type(" Edited.");
    cy.findByLabelText(/^part of speech/i, { selector: "input" }).click();
    cy.findByRole("option", { name: "Masculine noun" }).click();
    cy.findByRole("button", { name: "Save word" }).click();
    cy.findByText('"banco" added to vocabulary').should("be.visible");
    cy.request("/api/words/vocabulary?language=es")
      .its("body.items.0.examples.0")
      .should("deep.equal", { text: BENCH, translation: "Another translation of the example (mock). Edited." });
  });

  it("isn't offered for an example without a text or with a typed translation", () => {
    newWordWithExample("banco", BENCH);
    translationField().type("We sat on a bench.");
    translateButton().should("not.exist");

    cy.findByPlaceholderText("Example text").clear();
    translationField().clear();
    translateButton().should("not.exist");
  });

  it("says so under the field when it couldn't translate, until the example changes", () => {
    newWordWithExample("unwritable", "Una frase sin traducción.");

    translateButton().click();
    cy.findByText("Couldn't translate this example").should("be.visible");
    translationField().should("have.value", "").and("have.attr", "aria-invalid", "true");

    cy.findByPlaceholderText("Example text").type(" Otra vez.");
    cy.findByText("Couldn't translate this example").should("not.exist");
  });
});
