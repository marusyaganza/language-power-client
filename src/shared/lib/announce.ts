/** The id of the one live region (`LiveRegion`), rendered from page load in the app's providers. */
export const LIVE_REGION_ID = "app-live-region";

/** Long enough for screen readers to notice the region was emptied before the new text arrives. */
const WRITE_DELAY_MS = 100;

let pendingWrite: ReturnType<typeof setTimeout> | undefined;

/**
 * Has screen readers read `message` out without moving focus (WCAG 4.1.3 Status Messages). A later
 * message replaces one not yet written. `region` is for tests; the app uses the live region.
 */
export function announce(
  message: string,
  region: Pick<HTMLElement, "textContent"> | null = document.getElementById(LIVE_REGION_ID),
) {
  if (!region) return;
  clearTimeout(pendingWrite);
  // Screen readers read a change: emptied first, the same message twice is still read twice.
  region.textContent = "";
  pendingWrite = setTimeout(() => {
    region.textContent = message;
  }, WRITE_DELAY_MS);
}
