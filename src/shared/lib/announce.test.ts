import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { announce } from "./announce";

describe("announce", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("empties the region, then writes the message into it", () => {
    const region = { textContent: "Word deleted" };
    announce("Correct", region);
    expect(region.textContent).toBe("");
    vi.runAllTimers();
    expect(region.textContent).toBe("Correct");
  });

  it("writes the same message again, so it's read again", () => {
    const region = { textContent: "" };
    announce("Correct", region);
    vi.runAllTimers();
    announce("Correct", region);
    expect(region.textContent).toBe("");
    vi.runAllTimers();
    expect(region.textContent).toBe("Correct");
  });

  it("keeps only the last of messages sent at once", () => {
    const region = { textContent: "" };
    announce("Text saved", region);
    announce("Word deleted", region);
    vi.runAllTimers();
    expect(region.textContent).toBe("Word deleted");
  });
});
