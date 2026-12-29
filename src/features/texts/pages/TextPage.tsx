import { useCallback, useMemo, useState } from "react";
import { Alert, Anchor, Button, Container, Group, Skeleton, Stack, Switch, Text, Title } from "@mantine/core";
import { IconArrowLeft, IconPencil } from "@tabler/icons-react";
import { Link, useParams } from "react-router-dom";
import { languageOptionLabel, SUPPORTED_LANGUAGES } from "@/context/language";
import { useCurrentUser } from "@/features/auth";
import { useWordNames } from "@/features/words";
import { QueryState } from "@/shared/components/QueryState";
import { loadUserPrefs, saveUserPrefs } from "@/shared/lib/userPrefs";
import { paths } from "@/shared/paths";
import { formatLength, formatTextDate, parseTextId, previewOf, textLabel } from "../lib/textDisplay";
import { ClickableText } from "../components/ClickableText";
import { PhraseBar } from "../components/PhraseBar";
import { WordPanel, type Lookup, type PanelMode } from "../components/WordPanel";
import { savedNames } from "../lib/savedWords";
import type { Phrase, PhraseSelection } from "../lib/selection";
import { sentenceAround } from "../lib/sentence";
import { characterCount } from "../lib/textForm";
import { useText } from "../queries";
import type { Text as TextData } from "../schemas";

/**
 * Reading a text: click a word to look it up in a panel beside it, and save it with its sentence; or select
 * a phrase to save it with a word form filled by AI.
 */
export function TextPage() {
  const textId = parseTextId(useParams().textId);
  if (textId === null) {
    return (
      <Container size="md" py="xl">
        <Alert color="rose" variant="light" title="This text doesn't exist" />
      </Container>
    );
  }
  return <ReadText textId={textId} />;
}

function languageName(value: string): string {
  const option = SUPPORTED_LANGUAGES.find((l) => l.value === value);
  return option ? languageOptionLabel(option) : value;
}

/** The language's plain name, for sentences ("Look up in Korean"). */
function languageLabel(value: string): string {
  return SUPPORTED_LANGUAGES.find((l) => l.value === value)?.label ?? value;
}

function ReadText({ textId }: { textId: number }) {
  const text = useText(textId);

  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        <Anchor component={Link} to={paths.texts} size="sm">
          <Group gap={4} component="span">
            <IconArrowLeft size={14} />
            All texts
          </Group>
        </Anchor>
        <QueryState query={text} loading={<Skeleton height={320} radius="sm" />} errorTitle="Couldn't load this text">
          {(loaded) => <TextReader text={loaded} />}
        </QueryState>
      </Stack>
    </Container>
  );
}

/** Whether texts mark saved words: on unless the user turned it off, remembered per user. */
function useMarksShown(): [boolean, (shown: boolean) => void] {
  const userId = useCurrentUser().data?.id;
  const [shown, setShown] = useState(() =>
    userId === undefined ? true : (loadUserPrefs(userId).markSavedWords ?? true),
  );
  const change = (next: boolean) => {
    setShown(next);
    if (userId !== undefined) saveUserPrefs(userId, { markSavedWords: next });
  };
  return [shown, change];
}

function TextReader({ text }: { text: TextData }) {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [panelOpened, setPanelOpened] = useState(false);
  const length = characterCount(text.body);
  const { body } = text;
  const names = useWordNames(text.language).data;
  // Until the names load (or if they can't), nothing is marked.
  const saved = useMemo(() => savedNames(names ?? []), [names]);
  const [marksShown, setMarksShown] = useMarksShown();
  const [selection, setSelection] = useState<PhraseSelection | null>(null);

  // Stable for a given text, so the (memoised) text doesn't re-render when the panel opens or closes.
  const openPanel = useCallback(
    (word: string, start: number, end: number, mode: PanelMode) => {
      const sentence = sentenceAround(body, start, end);
      setLookup((previous) => ({ id: (previous?.id ?? 0) + 1, word, sentence, mode }));
      setPanelOpened(true);
      // The selection is now the panel's: the bar goes, and the text isn't left highlighted.
      setSelection(null);
      window.getSelection()?.removeAllRanges();
    },
    [body, setSelection],
  );
  const handleWord = useCallback(
    (word: string, start: number) => openPanel(word, start, start + word.length, "lookup"),
    [openPanel],
  );
  const handlePhrase = useCallback(
    (phrase: Phrase) => openPanel(phrase.text, phrase.start, phrase.end, "form"),
    [openPanel],
  );

  return (
    <>
      <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
        <Stack gap={6} style={{ minWidth: 0 }}>
          <span className="app-label">
            {languageName(text.language)} · {formatLength(length)} · added {formatTextDate(text.created_at)}
          </span>
          <Title order={1} fz={{ base: 26, sm: 32 }} lh={1.2}>
            {textLabel(text.title, previewOf(text.body), length)}
          </Title>
        </Stack>
        <Button component={Link} to={paths.editText(text.id)} variant="default" leftSection={<IconPencil size={16} />}>
          Edit
        </Button>
      </Group>
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
        <Text size="sm" c="dimmed" style={{ flex: "1 1 24rem" }}>
          Click a word to look it up, or select a phrase to save it. With a keyboard: Tab to the text, move between
          words with the arrow keys, and press Enter; hold Shift with the arrows to select a phrase.
          {marksShown && " Words and phrases already in your vocabulary are highlighted and underlined."}
        </Text>
        <Switch
          label="Mark saved words"
          checked={marksShown}
          onChange={(event) => setMarksShown(event.currentTarget.checked)}
        />
      </Group>
      <ClickableText
        body={body}
        onWord={handleWord}
        saved={saved}
        marksShown={marksShown}
        onSelection={setSelection}
        onPhrase={handlePhrase}
      />
      {!panelOpened && <PhraseBar selection={selection} onSave={handlePhrase} />}
      <WordPanel
        opened={panelOpened}
        lookup={lookup}
        language={text.language}
        languageLabel={languageLabel(text.language)}
        onClose={() => setPanelOpened(false)}
      />
    </>
  );
}
