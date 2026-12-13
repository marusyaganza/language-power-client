// Accessibility checks with axe-core, run on the page as the browser renders it: it sees what Mantine
// renders from one line of JSX (a button with no name, say), which neither a linter nor a reviewer can.
import type { AxeResults, ImpactValue, Result, RunOptions } from "axe-core";

/** WCAG 2.2 Level A and AA, the app's target. axe tags each rule with the WCAG version that added it. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Violations of these impacts fail the test; the others are logged only. */
const FAILING_IMPACTS: ImpactValue[] = ["serious", "critical"];

interface AxeWindow {
  axe?: { run(context: Document, options: RunOptions): Promise<AxeResults> };
}

let axeSource: string | undefined;

/** Loads axe into the page once per page load. */
function injectAxe() {
  if (axeSource === undefined) {
    cy.readFile<string>("node_modules/axe-core/axe.min.js", { log: false }).then((source) => {
      axeSource = source;
    });
  }
  cy.window({ log: false }).then((win) => {
    if (!(win as AxeWindow).axe) win.eval(axeSource!);
  });
}

/**
 * One line per violation, then one per element it was found on (at most 5), with axe's reason: for
 * contrast, the measured ratio and colours.
 */
function describeViolation(screen: string, violation: Result): string[] {
  const { impact, id, help, nodes } = violation;
  const elements = nodes.slice(0, 5).map((node) => {
    const reason = (node.failureSummary ?? "").split("\n").slice(1).map((line) => line.trim()).join(" ");
    return `    ${node.target.join(" ")}: ${reason}`;
  });
  if (nodes.length > 5) elements.push(`    … and ${nodes.length - 5} more`);
  return [`[a11y] ${screen} | ${impact} | ${id} | ${nodes.length} | ${help}`, ...elements];
}

/**
 * Runs axe on the whole page and logs every violation, to the Cypress log and the terminal. Fails on serious
 * and critical ones. `screen` names what's checked, for the log ("vocabulary, page 2 (dark)").
 */
function checkA11y(screen: string) {
  injectAxe();
  cy.window({ log: false })
    .then((win) => (win as AxeWindow).axe!.run(win.document, { runOnly: { type: "tag", values: WCAG_TAGS } }))
    .then((results) => {
      const { violations } = results;
      for (const violation of violations) {
        Cypress.log({
          name: "a11y",
          message: `${violation.impact} ${violation.id} (${violation.nodes.length}): ${violation.help}`,
          consoleProps: () => ({ violation }),
        });
      }
      const lines = violations.flatMap((violation) => describeViolation(screen, violation));
      const failing = violations.filter((violation) => FAILING_IMPACTS.includes(violation.impact ?? null));
      // Asserted after the task, so a failing check still prints its report.
      cy.task("log", lines.length ? lines : [`[a11y] ${screen} | none`], { log: false }).then(() => {
        expect(
          failing.map((violation) => `${violation.impact} ${violation.id}: ${violation.help}`),
          `serious or critical accessibility violations on ${screen}`,
        ).to.deep.equal([]);
      });
    });
}

/** The system's light or dark preference, which the app follows until a user picks a theme. Chrome only. */
function emulateColorScheme(scheme: "light" | "dark" | null) {
  cy.then(() =>
    Cypress.automation("remote:debugger:protocol", {
      command: "Emulation.setEmulatedMedia",
      params: { features: scheme ? [{ name: "prefers-color-scheme", value: scheme }] : [] },
    }),
  );
}

Cypress.Commands.add("checkA11y", checkA11y);
Cypress.Commands.add("emulateColorScheme", emulateColorScheme);

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- Cypress declares its commands on this namespace
  namespace Cypress {
    interface Chainable {
      checkA11y: typeof checkA11y;
      emulateColorScheme: typeof emulateColorScheme;
    }
  }
}
