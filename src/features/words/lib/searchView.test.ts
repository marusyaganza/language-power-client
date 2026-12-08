import { describe, expect, it } from "vitest";
import { parseSearchView, queryToRun, searchViewParams } from "./searchView";

const urlAfterSearch = (query: string, language: string) => new URLSearchParams(searchViewParams(query, language));

describe("search view", () => {
  it("runs a search in the language it was made in", () => {
    const view = parseSearchView(urlAfterSearch("galore", "en"));
    expect(queryToRun(view, "en")).toBe("galore");
  });

  it("doesn't search again when the language changes", () => {
    const view = parseSearchView(urlAfterSearch("galore", "en"));
    expect(view.query).toBe("galore");
    expect(queryToRun(view, "ko")).toBe("");
  });

  it("searches in the new language once the user submits again", () => {
    const view = parseSearchView(urlAfterSearch("galore", "ko"));
    expect(queryToRun(view, "ko")).toBe("galore");
    expect(queryToRun(view, "en")).toBe("");
  });

  it("treats a URL without a language as the current language", () => {
    const view = parseSearchView(new URLSearchParams("query=galore"));
    expect(view.language).toBeNull();
    expect(queryToRun(view, "es")).toBe("galore");
  });

  it("treats an empty language as missing", () => {
    expect(parseSearchView(new URLSearchParams("query=galore&language=")).language).toBeNull();
  });

  it("has no query on a bare search page", () => {
    expect(queryToRun(parseSearchView(new URLSearchParams()), "en")).toBe("");
  });
});
