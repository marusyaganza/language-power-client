import { Alert, Anchor, Button, Container, Group, Skeleton, Stack, Text, Title } from "@mantine/core";
import { IconArrowLeft, IconPencil } from "@tabler/icons-react";
import { Link, useParams } from "react-router-dom";
import { languageOptionLabel, SUPPORTED_LANGUAGES } from "@/context/language";
import { QueryState } from "@/shared/components/QueryState";
import { paths } from "@/shared/paths";
import { formatLength, formatTextDate, parseTextId, previewOf, textLabel } from "../lib/textDisplay";
import { characterCount } from "../lib/textForm";
import { useText } from "../queries";
import classes from "./TextPage.module.css";

/** Reading a text. Words become clickable in the next step (texts-1-mvp X3). */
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
          {(loaded) => {
            const length = characterCount(loaded.body);
            return (
              <>
                <Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
                  <Stack gap={6} style={{ minWidth: 0 }}>
                    <span className="app-label">
                      {languageName(loaded.language)} · {formatLength(length)} · added {formatTextDate(loaded.created_at)}
                    </span>
                    <Title order={1} fz={{ base: 26, sm: 32 }} lh={1.2}>
                      {textLabel(loaded.title, previewOf(loaded.body), length)}
                    </Title>
                  </Stack>
                  <Button
                    component={Link}
                    to={paths.editText(loaded.id)}
                    variant="default"
                    leftSection={<IconPencil size={16} />}
                  >
                    Edit
                  </Button>
                </Group>
                <Text className={classes.body}>{loaded.body}</Text>
              </>
            );
          }}
        </QueryState>
      </Stack>
    </Container>
  );
}
