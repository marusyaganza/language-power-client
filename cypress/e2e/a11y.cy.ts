// axe on every main screen, in both themes (support/a11y.ts). The app targets WCAG 2.2 Level AA; axe checks
// part of it, and serious or critical violations fail. `gato` is one of the mock dictionary's Spanish entries.

const THEMES = ["light", "dark"] as const;

/** What screen readers are given to read out (src/shared/lib/announce.ts). Written a moment after the event. */
function liveRegion() {
  return cy.get("#app-live-region").should("have.attr", "role", "status");
}

/**
 * Words saved straight through the API, so seeding spends no searches: 11 make two vocabulary pages, and
 * each has what every game needs (a gender, a picture, audio). The files aren't real; axe doesn't play them.
 */
function seedPlayableWords() {
  const origin = Cypress.config("baseUrl");
  for (let i = 0; i < 11; i++) {
    const name = `palabra${String(i).padStart(2, "0")}`;
    cy.request("POST", "/api/words/save", {
      uuid: `e2e-${name}`,
      name,
      language: "es",
      fl: "noun",
      defs: [`meaning number ${i}`],
      gender: i % 2 ? "feminine" : "masculine",
      img_url: `${origin}/favicon.ico`,
      img_desc: `picture for ${name}`,
      audio_url: `${origin}/e2e-missing-audio.mp3`,
    })
      .its("status")
      .should("eq", 201);
  }
}

/** Presses Tab (a real key press) until `target` has focus; fails after `limit` presses. */
function tabTo(target: () => Cypress.Chainable<JQuery<HTMLElement>>, limit = 30) {
  cy.press(Cypress.Keyboard.Keys.TAB);
  target().then(($target) => {
    if ($target.is(":focus")) return;
    if (limit <= 1) throw new Error("Tab never reached the element");
    tabTo(target, limit - 1);
  });
}

/** Waits for a modal to finish fading in: halfway, axe would measure the contrast of see-through text. */
function dialogShown() {
  cy.findByRole("dialog").should("be.visible").and("have.css", "opacity", "1");
}

const GAMES: { name: string; answer: () => void }[] = [
  { name: "Pick the Meaning", answer: () => cy.findAllByRole("radio").first().check({ force: true }) },
  { name: "Pick the Word", answer: () => cy.findAllByRole("radio").first().check({ force: true }) },
  { name: "Type the Word", answer: () => cy.findByRole("textbox", { name: "Your answer" }).type("x") },
  { name: "Listen & Type", answer: () => cy.findByRole("textbox", { name: "Your answer" }).type("x") },
  { name: "Name the Picture", answer: () => cy.findByRole("textbox", { name: "Your answer" }).type("x") },
  { name: "Noun Gender", answer: () => cy.findAllByRole("checkbox").first().check({ force: true }) },
];

for (const theme of THEMES) {
  describe(`Accessibility, ${theme} theme`, () => {
    /** Visits a page and checks that the theme under test is the one shown. */
    function visit(url: string) {
      cy.visit(url);
      cy.get("html").should("have.attr", "data-mantine-color-scheme", theme);
    }

    function check(screen: string) {
      cy.checkA11y(`${screen} (${theme})`);
    }

    beforeEach(() => {
      cy.emulateColorScheme(theme);
    });

    afterEach(() => {
      cy.emulateColorScheme(null);
    });

    it("landing, login and sign-up", () => {
      visit("/");
      cy.findByRole("heading", { level: 1 }).should("be.visible");
      check("landing");

      visit("/login");
      // The link appears once the server says signup is open.
      cy.findByRole("link", { name: "Sign up" }).should("be.visible");
      check("login");

      visit("/signup");
      cy.findByRole("button", { name: "Sign up" }).should("be.visible");
      check("sign-up");
    });

    it("search with a result, and a toast", () => {
      cy.signUp();
      visit("/words/search?query=gato");
      cy.findByRole("heading", { name: "gato" }).should("be.visible");
      check("search with a result");

      cy.findAllByRole("button", { name: "Save to vocabulary" }).first().click();
      // Once it has slid in, as with a modal.
      cy.findByText('"gato" saved to vocabulary')
        .closest(".mantine-Notification-root")
        .should("be.visible")
        .and("have.css", "opacity", "1");
      liveRegion().should("have.text", '"gato" saved to vocabulary');
      check("search, word saved (toast)");
    });

    it("vocabulary, both pages, and the word form", () => {
      cy.signUp();
      seedPlayableWords();
      visit("/words/vocabulary?sort=name");
      cy.findByRole("heading", { name: "palabra00" }).should("be.visible");
      check("vocabulary, page 1");

      cy.findByRole("button", { name: "Next page" }).click();
      cy.findByRole("heading", { name: "palabra10" }).should("be.visible");
      check("vocabulary, page 2");

      cy.findByRole("button", { name: "Edit word" }).click();
      dialogShown();
      check("word form modal");

      visit("/words/new");
      cy.findByLabelText(/^word/i, { selector: "input" }).should("be.visible");
      check("new word page");

      // An AI example, then the toast when none could be written (the mock refuses "unwritable").
      cy.findByLabelText(/^word/i, { selector: "input" }).type("unwritable");
      cy.findByRole("textbox", { name: "Definition 1" }).type("a word no example is written for");
      cy.findByRole("button", { name: "Write an example with AI for definition 1" }).click();
      cy.findByText(/^Couldn't generate an example/)
        .closest(".mantine-Notification-root")
        .should("be.visible")
        .and("have.css", "opacity", "1");
      check("new word page, AI example failed (toast)");

      // An example's translate button, then its error under the field (the mock refuses "unwritable" here too).
      cy.findByRole("button", { name: "Add example" }).click();
      cy.findAllByPlaceholderText("Example text").last().type("Una frase.");
      cy.findByRole("button", { name: /^Translate example \d+ with AI$/ }).should("be.visible");
      check("new word page, translate button");
      cy.findByRole("button", { name: /^Translate example \d+ with AI$/ }).click();
      cy.findByText("Couldn't translate this example").should("be.visible");
      check("new word page, translation failed");
    });

    it("texts: list, reading, the form and its dialogs", () => {
      cy.signUp();
      // A saved word, so the reading view shows a mark.
      const pasa = { uuid: "e2e-pasa", name: "pasa", language: "es", fl: "verb", defs: ["to happen"] };
      cy.request("POST", "/api/words/save", pasa);
      cy.request("POST", "/api/texts", { title: "Berlín", language: "es", body: "¿Qué pasa?\nMi gato duerme." })
        .its("body.id")
        .then((id: number) => {
          visit("/texts");
          cy.findByRole("link", { name: "Berlín" }).should("be.visible");
          check("texts list");

          cy.findByRole("button", { name: 'Delete "Berlín"' }).click();
          dialogShown();
          check("delete text dialog");
          cy.findByRole("dialog").findByRole("button", { name: "Cancel" }).click();
          cy.findByRole("dialog").should("not.exist");

          visit(`/texts/${id}`);
          cy.findByRole("heading", { name: "Berlín" }).should("be.visible");
          check("text, reading");

          cy.contains("[data-start]", /^gato$/).click();
          cy.findByRole("dialog").findByRole("heading", { name: "gato" }).should("be.visible");
          dialogShown();
          check("text, word panel with a result");
          cy.findByRole("dialog").findByRole("button", { name: "Close" }).click();
          cy.findByRole("dialog").should("not.exist");

          // A phrase selected: the bar, then the form filled by AI, then the form when the AI fails.
          cy.contains("[data-start]", /^Mi$/).then(($from) =>
            cy.contains("[data-start]", /^gato$/).then(($to) => {
              const range = $from[0].ownerDocument.createRange();
              range.setStart($from[0].firstChild as Node, 0);
              range.setEnd($to[0].firstChild as Node, 4);
              $from[0].ownerDocument.getSelection()?.addRange(range);
            }),
          );
          cy.findByRole("button", { name: "Save phrase" }).should("be.visible");
          check("text, phrase bar");
          cy.findByRole("button", { name: "Save phrase" }).click();
          cy.findByRole("dialog", { name: "New phrase" }).findByRole("button", { name: "Try another meaning" });
          dialogShown();
          check("text, phrase form filled by AI");
          cy.intercept("POST", "/api/texts/word-form", { statusCode: 503, body: { detail: "The AI is busy, try again later" } });
          cy.findByRole("button", { name: "Try another meaning" }).click();
          cy.findByText("Couldn't fill the form with AI").should("be.visible");
          check("text, phrase form when the AI fails");
          cy.findByRole("dialog").findByRole("button", { name: "Close" }).click();
          cy.findByRole("dialog").should("not.exist");

          visit(`/texts/${id}/edit`);
          cy.findByRole("textbox", { name: "Title" }).should("have.value", "Berlín").type(" 2");
          check("text form, edit");
          cy.findByRole("button", { name: "Cancel" }).click();
          dialogShown();
          check("discard changes dialog");
          // Leave through the dialog, not by loading a page: the unsaved form's beforeunload handler could
          // open the browser's own "Leave site?" prompt, which Cypress waits on forever.
          cy.findByRole("dialog").findByRole("button", { name: "Discard" }).click();
          cy.location("pathname").should("eq", `/texts/${id}`);

          visit("/texts/new");
          cy.findByRole("button", { name: "Save text" }).click();
          cy.findByText("Paste or type a text").should("be.visible");
          check("text form, new, with an error");

          cy.findByRole("textbox", { name: /^Text/ }).type("1\n00:00:01,000 --> 00:00:02,000\n<i>¿Qué pasa?</i>", {
            delay: 0,
          });
          check("text form, subtitles pasted");
          cy.findByRole("button", { name: "Clean up subtitles" }).click();
          cy.findByRole("button", { name: "Undo" }).should("be.visible");
          check("text form, subtitles cleaned up");

          // Not left unsaved for the next test's page load, for the same reason.
          cy.findByRole("navigation", { name: "Main" }).findByRole("link", { name: "Texts" }).click();
          cy.findByRole("dialog").findByRole("button", { name: "Discard" }).click();
          cy.location("pathname").should("eq", "/texts");
        });
    });

    it("phone menu", () => {
      cy.signUp();
      cy.viewport("iphone-x");
      visit("/words/search");
      cy.findByRole("button", { name: "Open menu" }).click();
      dialogShown();
      cy.findByRole("dialog", { name: "Menu" }).findByRole("button", { name: "Close" }).should("be.visible");
      check("phone menu");
    });

    it("games list and schedule settings", () => {
      cy.signUp();
      seedPlayableWords();
      visit("/games");
      cy.findByRole("link", { name: /Pick the Meaning/ }).should("be.visible");
      check("games list");
      // axe doesn't judge whether focus can be seen. With real Tab presses, as a keyboard user,
      // :focus-visible applies and the card must show an outline.
      tabTo(() => cy.findByRole("link", { name: /Pick the Meaning/ }));
      cy.focused().should("have.css", "outline-style", "solid").and("not.have.css", "outline-width", "0px");

      cy.findByRole("button", { name: "Schedule settings" }).click();
      dialogShown();
      check("schedule settings modal");
    });

    for (const game of GAMES) {
      it(`${game.name}: question and feedback`, () => {
        cy.signUp();
        seedPlayableWords();
        // Review mode plays any saved word, due or not.
        visit("/games?mode=review");
        cy.findByRole("link", { name: new RegExp(game.name) }).click();
        cy.findByRole("progressbar", { name: /^Question 1 of / }).should("exist");
        check(`${game.name}, question`);

        game.answer();
        cy.findByRole("button", { name: "Check" }).click();
        cy.findByRole("button", { name: "Continue" }).should("be.visible");
        // The grade is read out, and the answer after a miss ("x" always misses; an option may not).
        liveRegion().invoke("text").should("match", /^(Correct|Not quite\. The answer was \S.*\.)$/);
        check(`${game.name}, feedback`);
      });
    }
  });
}

// Keyboard use that axe doesn't check. Real key presses (cy.press), as a keyboard user makes them.
describe("Keyboard", () => {
  for (const page of ["/login", "/signup"]) {
    it(`reaches and uses the show-password button on ${page}`, () => {
      cy.visit(page);
      cy.findByLabelText(/^password/i, { selector: "input" }).as("password").focus().type("secret-1");
      cy.get("@password").should("have.attr", "type", "password");

      // The next Tab stop after the field is its button, not the one after it.
      cy.press(Cypress.Keyboard.Keys.TAB);
      cy.focused().should("have.attr", "aria-label", "Toggle password visibility");

      cy.press(Cypress.Keyboard.Keys.SPACE);
      cy.get("@password").should("have.attr", "type", "text");
      cy.focused().should("have.attr", "aria-pressed", "true");
    });
  }
});
