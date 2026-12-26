import { Button, Container, Paper, Skeleton, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { IconFileText, IconPlus } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/context/language";
import { PageHeader } from "@/shared/components/PageHeader";
import { QueryState } from "@/shared/components/QueryState";
import { paths } from "@/shared/paths";
import { TextListItem } from "../components/TextListItem";
import { textLabel } from "../lib/textDisplay";
import { useDeleteText, useTexts } from "../queries";
import type { TextSummary } from "../schemas";

export function TextsPage() {
  const { language, SUPPORTED_LANGUAGES } = useLanguage();
  const languageLabel = SUPPORTED_LANGUAGES.find((l) => l.value === language)?.label ?? language;
  const texts = useTexts(language);
  const remove = useDeleteText();

  function handleDelete(text: TextSummary) {
    modals.openConfirmModal({
      title: "Delete text",
      children: (
        <Text size="sm">
          Delete "{textLabel(text.title, text.preview, text.length)}"? Saved words stay in your vocabulary.
        </Text>
      ),
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "scarlet" },
      onConfirm: () => remove.mutate({ textId: text.id }),
    });
  }

  const newTextButton = (
    <Button component={Link} to={paths.newText} leftSection={<IconPlus size={16} />}>
      New text
    </Button>
  );

  return (
    <Container size="md" py="xl">
      <Stack gap="xl">
        <PageHeader
          kicker={`Texts · ${languageLabel}`}
          title="Your texts"
          description="Paste subtitles, lyrics or a dialogue, read it, and save the words you don't know."
          actions={newTextButton}
        />

        <QueryState
          query={texts}
          loading={
            <Stack gap="md">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} height={76} radius="sm" />
              ))}
            </Stack>
          }
          errorTitle="Couldn't load your texts"
          isEmpty={(items) => items.length === 0}
          empty={
            <Paper withBorder p="xl" className="app-frame" style={{ borderColor: "var(--app-border)" }}>
              <Stack align="center" gap="sm">
                <IconFileText size={32} color="var(--app-signal)" />
                <Text ta="center">You have no {languageLabel} texts yet.</Text>
              </Stack>
            </Paper>
          }
        >
          {(items) => (
            <Stack gap="md">
              {items.map((text) => (
                <TextListItem
                  key={text.id}
                  text={text}
                  deleting={remove.isPending && remove.variables?.textId === text.id}
                  onDelete={handleDelete}
                />
              ))}
            </Stack>
          )}
        </QueryState>
      </Stack>
    </Container>
  );
}
