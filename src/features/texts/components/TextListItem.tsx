import { Anchor, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { paths } from "@/shared/paths";
import { formatLength, formatTextDate, textLabel } from "../lib/textDisplay";
import type { TextSummary } from "../schemas";

interface TextListItemProps {
  text: TextSummary;
  /** This text's delete is on its way to the server. */
  deleting: boolean;
  onDelete: (text: TextSummary) => void;
}

export function TextListItem({ text, deleting, onDelete }: TextListItemProps) {
  const label = textLabel(text.title, text.preview, text.length);
  const edited = text.updated_at !== text.created_at;

  return (
    <Paper withBorder p="md" className="app-frame" style={{ borderColor: "var(--app-border)" }}>
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
        <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
          <Anchor component={Link} to={paths.text(text.id)} fz="lg" lineClamp={2}>
            {label}
          </Anchor>
          <Text size="sm" c="dimmed">
            {formatLength(text.length)} · added {formatTextDate(text.created_at)}
            {edited && ` · edited ${formatTextDate(text.updated_at)}`}
          </Text>
        </Stack>
        <Group gap="xs" wrap="nowrap">
          <Button
            component={Link}
            to={paths.editText(text.id)}
            variant="default"
            size="xs"
            leftSection={<IconPencil size={14} />}
            aria-label={`Edit "${label}"`}
          >
            Edit
          </Button>
          <Button
            variant="default"
            size="xs"
            leftSection={<IconTrash size={14} />}
            loading={deleting}
            onClick={() => onDelete(text)}
            aria-label={`Delete "${label}"`}
          >
            Delete
          </Button>
        </Group>
      </Group>
    </Paper>
  );
}
