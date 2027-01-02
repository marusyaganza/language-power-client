import { VisuallyHidden } from "@mantine/core";
import { LIVE_REGION_ID } from "@/shared/lib/announce";

/**
 * The live region `announce` writes into. It exists from page load: a region added together with its
 * text isn't read by every screen reader (Firefox with Orca misses Mantine's notifications).
 */
export function LiveRegion() {
  return <VisuallyHidden id={LIVE_REGION_ID} role="status" aria-live="polite" aria-atomic="true" />;
}
