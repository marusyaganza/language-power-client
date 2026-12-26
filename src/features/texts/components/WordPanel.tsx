import { useState } from "react";
import { Checkbox, Drawer, Paper, Stack, Text, useMatches } from "@mantine/core";
import { SearchBar, SearchResults } from "@/features/words";
import { withSentence } from "../lib/withSentence";

/** A click on a word of the text. `id` changes with every click, so the panel starts over even for the same word. */
export interface Lookup {
  id: number;
  word: string;
  sentence: string;
}

interface WordPanelProps {
  opened: boolean;
  /** The last word clicked; kept while the panel closes, so it doesn't empty during the animation. */
  lookup: Lookup | null;
  /** The text's language: words are looked up in it, whatever the study language. */
  language: string;
  languageLabel: string;
  onClose: () => void;
}

/**
 * The dictionary beside the text: on the right on a wide screen, from the bottom on a phone. The page
 * under it never changes, so closing it leaves the text exactly where it was.
 */
export function WordPanel({ opened, lookup, language, languageLabel, onClose }: WordPanelProps) {
  const position = useMatches<"bottom" | "right">({ base: "bottom", sm: "right" });
  const size = useMatches({ base: "85%", sm: "lg" });

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position={position}
      size={size}
      title={`Look up in ${languageLabel}`}
      // Light, so the text stays readable beside the panel.
      overlayProps={{ backgroundOpacity: 0.25 }}
    >
      {lookup && <LookupView key={lookup.id} lookup={lookup} language={language} />}
    </Drawer>
  );
}

function LookupView({ lookup, language }: { lookup: Lookup; language: string }) {
  const [query, setQuery] = useState(lookup.word);
  const [addSentence, setAddSentence] = useState(true);

  return (
    <Stack gap="lg">
      <Stack gap={4}>
        {/* Remount when a suggestion is picked, so the box shows what's searched. */}
        <SearchBar key={query} initialQuery={query} onSearch={setQuery} />
        <Text size="xs" c="dimmed">
          Not the dictionary form? Edit it and press Enter: cantaba → cantar, 책을 → 책.
        </Text>
      </Stack>

      <Paper withBorder p="sm" className="app-frame" style={{ borderColor: "var(--app-border)" }}>
        <Stack gap="xs">
          <span className="app-label">From the text</span>
          <Text>{lookup.sentence}</Text>
          <Checkbox
            label="Add this sentence as an example"
            checked={addSentence}
            onChange={(event) => setAddSentence(event.currentTarget.checked)}
          />
        </Stack>
      </Paper>

      <SearchResults
        query={query}
        language={language}
        onSearch={setQuery}
        prepareSave={addSentence ? (word) => withSentence(word, lookup.sentence) : undefined}
      />
    </Stack>
  );
}
