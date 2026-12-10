// The search page's view as URL search params: the query and the language it was searched in.
// Every dictionary search uses up a demo search, so a query only runs in the language it was typed for.

export interface SearchView {
  query: string;
  /** The language the query was searched in; null for links made before the language was in the URL. */
  language: string | null;
}

export function parseSearchView(params: URLSearchParams): SearchView {
  return { query: params.get("query") ?? "", language: params.get("language") || null };
}

export function searchViewParams(query: string, language: string): Record<string, string> {
  return { query, language };
}

/**
 * The query to send to the dictionary in `currentLanguage`: the URL's query, or "" (no request) when it was
 * searched in another language. A URL without a language counts as the current one.
 */
export function queryToRun(view: SearchView, currentLanguage: string): string {
  return view.language === null || view.language === currentLanguage ? view.query : "";
}
