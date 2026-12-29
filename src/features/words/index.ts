// Public surface of the words feature. Pages are imported by path from the router so they can be lazy-loaded.
export { useCreateWord, useWordNames, wordKeys } from "./queries";
export type { Word, Example } from "./schemas";
export { SearchBar } from "./components/SearchBar";
export { SearchResults } from "./components/SearchResults";
export { WordForm } from "./components/WordForm";
export { emptyWordForm, toWordCreate, usesTranslations, type WordFormValues } from "./lib/wordForm";
