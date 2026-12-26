import { Group, Stack, Text } from "@mantine/core";
import { IconFlask, IconMoodConfuzed } from "@tabler/icons-react";
import { isApiError } from "@/api/errors";
import { QueryState } from "@/shared/components/QueryState";
import { canRetrySearch } from "../lib/searchRetry";
import { useSaveWord, useWordSearch } from "../queries";
import type { Word } from "../schemas";
import { DictionaryCredit } from "./DictionaryCredit";
import { QueryLinks } from "./QueryLinks";
import { WordCard } from "./WordCard";

interface SearchResultsProps {
  /** Searched as soon as it's set; empty: nothing is searched or shown. */
  query: string;
  language: string;
  /** A suggestion or mock-dictionary word was picked: search it instead. */
  onSearch: (query: string) => void;
  /** Changes a result before it's saved (the texts panel adds the sentence it came from). */
  prepareSave?: (word: Word) => Word;
}

/** The dictionary's results for `query`: spelling suggestions, the entries with Save, and the dictionary's credit. */
export function SearchResults({ query, language, onSearch, prepareSave }: SearchResultsProps) {
  const search = useWordSearch(query, language);
  const { mutate: save, isPending: isSaving } = useSaveWord();

  return (
    <QueryState
      query={search}
      // 429s are the demo's search limits; their messages say which one.
      errorTitle={isApiError(search.error) && search.error.status === 429 ? "Search limit reached" : "Search failed"}
      canRetry={canRetrySearch}
      isEmpty={(data) => data.words.length === 0 && data.suggestions.length === 0 && data.mock_queries.length === 0}
      empty={
        <Text c="dimmed" ta="center">
          No results found for "{query}".
        </Text>
      }
    >
      {({ words, suggestions, mock_queries }) => (
        <>
          {mock_queries.length > 0 && (
            <QueryLinks
              icon={<IconFlask size={20} />}
              // Only the backend's mock mode (local development and tests) sends these. The demo
              // searches the real dictionary.
              title={`"${query}" isn't in the mock dictionary`}
              description="The backend runs with a mock dictionary, which only has these words:"
              queries={mock_queries}
              onSelect={onSearch}
            />
          )}

          {suggestions.length > 0 && (
            <QueryLinks
              icon={<IconMoodConfuzed size={20} />}
              title={`"${query}" doesn't quite ring a bell — maybe one of these?`}
              queries={suggestions}
              onSelect={onSearch}
            />
          )}

          <Stack gap="lg">
            {words.map((word) => (
              <WordCard
                key={word.uuid ?? word.name}
                word={word}
                onSave={(picked) => save(prepareSave ? prepareSave(picked) : picked)}
                isSaving={isSaving}
              />
            ))}
            {/* After the results, so it doesn't compete with them; the logo can't be smaller than 50 px. */}
            {words.length > 0 && (
              <Group justify="flex-end">
                <DictionaryCredit language={language} />
              </Group>
            )}
          </Stack>
        </>
      )}
    </QueryState>
  );
}
