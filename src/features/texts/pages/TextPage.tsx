import { useCallback, useState } from "react";
import { Alert, Anchor, Button, Container, Group, Skeleton, Stack, Text, Title } from "@mantine/core";
import { IconArrowLeft, IconPencil } from "@tabler/icons-react";
import { Link, useParams } from "react-router-dom";
import { languageOptionLabel, SUPPORTED_LANGUAGES } from "@/context/language";
import { QueryState } from "@/shared/components/QueryState";
import { paths } from "@/shared/paths";
import { formatLength, formatTextDate, parseTextId, previewOf, textLabel } from "../lib/textDisplay";
import { ClickableText } from "../components/ClickableText";
import { WordPanel, type Lookup } from "../components/WordPanel";
import { sentenceAround } from "../lib/sentence";
import { characterCount } from "../lib/textForm";
import { useText } from "../queries";
import type { Text as TextData } from "../schemas";

/** Reading a text: click a word to look it up in a panel beside it, and save it with its sentence. */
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

function TextReader({ text }: { text: TextData }) {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [panelOpened, setPanelOpened] = useState(false);
  const length = characterCount(text.body);
  const { body } = text;

  // Stable for a given text, so the (memoised) text doesn't re-render when the panel opens or closes.
  const handleWord = useCallback(
    (word: string, start: number) => {
      const sentence = sentenceAround(body, start, start + word.length);
      setLookup((previous) => ({ id: (previous?.id ?? 0) + 1, word, sentence }));
      setPanelOpened(true);
    },
    [body],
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
      <Text size="sm" c="dimmed">
        Click a word to look it up. With a keyboard: Tab to the text, move between words with the arrow keys, and
        press Enter.
      </Text>
      <ClickableText body={body} onWord={handleWord} />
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
