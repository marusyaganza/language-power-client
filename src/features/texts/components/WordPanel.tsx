import { useState } from "react";
import { Anchor, Button, Checkbox, Drawer, Group, Paper, Skeleton, Stack, Text, useMatches } from "@mantine/core";
import { IconAlertTriangle, IconInfoCircle, IconRefresh, IconSparkles } from "@tabler/icons-react";
import { isApiError } from "@/api/errors";
import { useAuthConfig } from "@/features/auth";
import {
  SearchBar,
  SearchResults,
  toWordCreate,
  useCreateWord,
  usesTranslations,
  useWordNames,
  WordForm,
} from "@/features/words";
import { comparableWord } from "../lib/savedWords";
import { wordFormValues } from "../lib/wordFormFill";
import { withSentence } from "../lib/withSentence";
import { useWordFormFill } from "../queries";

/** How the panel opens: the dictionary search, or a word form to fill (by AI where it can). */
export type PanelMode = "lookup" | "form";

/**
 * A word clicked in the text, or a phrase selected. `id` changes every time, so the panel starts over even
 * for the same word.
 */
export interface Lookup {
  id: number;
  /** The word, or the phrase with its spaces collapsed. */
  word: string;
  sentence: string;
  mode: PanelMode;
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

const isPhrase = (word: string) => /\s/.test(word);

/**
 * The dictionary, or a word form, beside the text: on the right on a wide screen, from the bottom on a phone.
 * The page under it never changes, so closing it leaves the text exactly where it was.
 */
export function WordPanel({ opened, lookup, language, languageLabel, onClose }: WordPanelProps) {
  const position = useMatches<"bottom" | "right">({ base: "bottom", sm: "right" });
  const size = useMatches({ base: "85%", sm: "lg" });
  // The mode chosen in the panel, for the lookup it was chosen in; a new lookup starts in its own mode.
  const [chosen, setChosen] = useState<{ id: number; mode: PanelMode } | null>(null);
  const mode = lookup && chosen?.id === lookup.id ? chosen.mode : (lookup?.mode ?? "lookup");
  const switchTo = (next: PanelMode) => {
    if (lookup) setChosen({ id: lookup.id, mode: next });
  };

  let title = `Look up in ${languageLabel}`;
  if (mode === "form" && lookup) title = isPhrase(lookup.word) ? "New phrase" : "New word";

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position={position}
      size={size}
      title={title}
      // Light, so the text stays readable beside the panel.
      overlayProps={{ backgroundOpacity: 0.25 }}
    >
      {lookup &&
        (mode === "lookup" ? (
          <LookupView key={lookup.id} lookup={lookup} language={language} onFill={() => switchTo("form")} />
        ) : (
          <FormView
            key={lookup.id}
            lookup={lookup}
            language={language}
            onSearchInstead={() => switchTo("lookup")}
            onSaved={onClose}
          />
        ))}
    </Drawer>
  );
}

function LookupView({ lookup, language, onFill }: { lookup: Lookup; language: string; onFill: () => void }) {
  const [query, setQuery] = useState(lookup.word);
  const [addSentence, setAddSentence] = useState(true);
  const { data: config } = useAuthConfig();

  return (
    <Stack gap="lg">
      <Stack gap={4}>
        {/* Remount when a suggestion is picked, so the box shows what's searched. */}
        <SearchBar key={query} initialQuery={query} onSearch={setQuery} />
        <Text size="xs" c="dimmed">
          Not the dictionary form? Edit it and press Enter: cantaba → cantar, 책을 → 책.
        </Text>
      </Stack>

      {/* For slang the dictionary doesn't have, or a word with a long list of meanings. */}
      {config?.texts_ai && (
        <Group gap="xs">
          <Button variant="default" size="xs" leftSection={<IconSparkles size={14} />} onClick={onFill}>
            Fill the form with AI
          </Button>
          <Text size="xs" c="dimmed">
            Its meaning in this sentence, to check and save
          </Text>
        </Group>
      )}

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

/** Why the AI couldn't fill the form: the API's reason when it's one meant for people, else a general one. */
function fillErrorMessage(error: unknown): string {
  if (isApiError(error) && error.kind === "http" && [422, 502, 503, 504].includes(error.status ?? 0)) {
    return error.message;
  }
  return "The AI isn't available right now. Fill it in yourself, or try again.";
}

interface FormViewProps {
  lookup: Lookup;
  language: string;
  onSearchInstead: () => void;
  onSaved: () => void;
}

/**
 * The word form for the selection, filled by AI with its meaning in this sentence and the sentence as the
 * example. Nothing is saved until Save. Without AI (failed, or none on this deployment) the form opens with
 * the name and the example, to fill in by hand.
 */
function FormView({ lookup, language, onSearchInstead, onSaved }: FormViewProps) {
  const { data: config } = useAuthConfig();
  const ai = config?.texts_ai ?? false;
  // The AI's definition the user turned down with "Try another meaning".
  const [rejected, setRejected] = useState<string | null>(null);
  const fill = useWordFormFill(
    { language, selection: lookup.word, sentence: lookup.sentence, rejected_definition: rejected },
    ai,
  );
  const names = useWordNames(language).data;
  const create = useCreateWord();

  if (ai && fill.isPending) {
    return (
      <Stack gap="lg" aria-busy="true">
        <Text size="sm" c="dimmed">
          Filling the form with AI…
        </Text>
        <Skeleton height={36} />
        <Skeleton height={36} />
        <Skeleton height={90} />
        <Skeleton height={90} />
      </Stack>
    );
  }

  const filled = ai && fill.isSuccess ? fill.data : null;
  const savedName = filled && names?.some((name) => comparableWord(name) === comparableWord(filled.name));

  return (
    <Stack gap="lg">
      {filled && (
        <Group justify="space-between" gap="xs">
          <Text size="sm" c="dimmed" style={{ flex: "1 1 14rem" }}>
            Filled by AI with the meaning in this sentence. Check it before saving.
          </Text>
          <Button
            variant="default"
            size="xs"
            leftSection={<IconRefresh size={14} />}
            onClick={() => setRejected(filled.definition)}
          >
            Try another meaning
          </Button>
        </Group>
      )}
      {ai && fill.isError && (
        <Paper withBorder p="sm" style={{ borderColor: "var(--app-border)" }}>
          <Group gap="xs" wrap="nowrap" align="flex-start">
            <IconAlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
            <Stack gap="xs" align="flex-start">
              <Text size="sm" fw={600}>
                Couldn't fill the form with AI
              </Text>
              <Text size="sm">{fillErrorMessage(fill.error)}</Text>
              <Button variant="default" size="xs" loading={fill.isFetching} onClick={() => fill.refetch()}>
                Try again
              </Button>
            </Stack>
          </Group>
        </Paper>
      )}
      {savedName && (
        <Group gap={6} wrap="nowrap" align="flex-start">
          <IconInfoCircle size={18} style={{ flexShrink: 0 }} aria-hidden />
          <Text size="sm">
            “{filled.name}” is already in your vocabulary. You can still save this meaning as its own entry.
          </Text>
        </Group>
      )}
      <Anchor component="button" type="button" size="sm" onClick={onSearchInstead} style={{ alignSelf: "flex-start" }}>
        Search the dictionary instead
      </Anchor>
      <WordForm
        // A new answer (another meaning, or the AI's after a retry) starts the form over.
        key={`${rejected ?? ""}|${filled ? "ai" : "manual"}`}
        mode="create"
        language={language}
        initialValues={wordFormValues(lookup.word, lookup.sentence, filled)}
        showTranslations={usesTranslations(language)}
        submitLabel={isPhrase(lookup.word) ? "Save phrase" : "Save word"}
        isPending={create.isPending}
        onSubmit={(values) => create.mutate(toWordCreate(values, language), { onSuccess: onSaved })}
      />
    </Stack>
  );
}
