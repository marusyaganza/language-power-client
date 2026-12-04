// Korean typing as an input method does it, through Chrome's DevTools protocol (CDP). `cy.type` can't:
// it sends plain key events, with no syllable "being composed". With CDP the browser's own input-method
// handling runs, so key presses during a composition really have `isComposing` true, as with a Korean
// keyboard. Chrome-family browsers only (Chrome, Electron); Safari's quirk (keyCode 229 without
// `isComposing`) stays covered by the unit test of src/shared/lib/ime.ts.

function cdp(command: string, params: Record<string, unknown>) {
  return cy.then(() => Cypress.automation("remote:debugger:protocol", { command, params }));
}

/**
 * Types `committed` as finished text, then leaves `composing` as a syllable still being composed: what's
 * on screen after typing "가게" on a Korean keyboard, before the last syllable is finished. Types into the
 * focused element.
 */
function imeType(committed: string, composing = "") {
  if (committed) cdp("Input.insertText", { text: committed });
  if (composing) {
    cdp("Input.imeSetComposition", {
      text: composing,
      selectionStart: composing.length,
      selectionEnd: composing.length,
    });
  }
}

/** Finishes the syllable being composed: the input method commits `text`, as when the next key starts a new one. */
function imeCommit(text: string) {
  cdp("Input.insertText", { text });
}

/**
 * A real Enter key press. `text: "\r"` makes it a key that types, so the browser runs its default action:
 * Enter in a form's text field submits the form, unless the keydown was cancelled.
 */
function pressEnter() {
  const key = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
  cdp("Input.dispatchKeyEvent", { type: "keyDown", text: "\r", unmodifiedText: "\r", ...key });
  cdp("Input.dispatchKeyEvent", { type: "keyUp", ...key });
}

// Makes this file a module, so `declare global` below applies.
export {};

Cypress.Commands.add("imeType", imeType);
Cypress.Commands.add("imeCommit", imeCommit);
Cypress.Commands.add("pressEnter", pressEnter);

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Cypress declares its commands on this namespace
  namespace Cypress {
    interface Chainable {
      imeType: typeof imeType;
      imeCommit: typeof imeCommit;
      pressEnter: typeof pressEnter;
    }
  }
}
