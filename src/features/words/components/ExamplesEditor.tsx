import { ActionIcon, Button, Group, Stack, Text, TextInput, Tooltip } from "@mantine/core";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { WORD_LIMITS, type ExampleDraft } from "../lib/wordForm";

interface ExamplesEditorProps {
  examples: ExampleDraft[];
  onExamplesChange: (examples: ExampleDraft[]) => void;
  hideTranslation?: boolean;
  /** Shown in an example's translation field, e.g. a translate button; null for none. */
  translationAction?: (index: number) => ReactNode;
  /** The error under an example's translation field, if any. */
  translationError?: (index: number) => string | null;
}

export function ExamplesEditor({
  examples,
  onExamplesChange,
  hideTranslation,
  translationAction,
  translationError,
}: ExamplesEditorProps) {
  function updateExample(index: number, field: keyof ExampleDraft, value: string) {
    const next = [...examples];
    next[index] = { ...next[index], [field]: value };
    onExamplesChange(next);
  }

  function removeExample(index: number) {
    onExamplesChange(examples.filter((_, i) => i !== index));
  }

  function addExample() {
    onExamplesChange([...examples, { text: "", translation: "" }]);
  }

  return (
    <Stack gap="xs">
      <Text size="sm" fw={600}>
        Examples
      </Text>
      {examples.map((ex, i) => (
        <Group key={i} gap="xs" wrap="nowrap" align="flex-start">
          <Stack gap={4} style={{ flex: 1 }}>
            <TextInput
              placeholder="Example text"
              value={ex.text}
              onChange={(e) => updateExample(i, "text", e.currentTarget.value)}
            />
            {!hideTranslation && (
              <TextInput
                placeholder="Translation (optional)"
                value={ex.translation}
                onChange={(e) => updateExample(i, "translation", e.currentTarget.value)}
                rightSection={translationAction?.(i)}
                rightSectionPointerEvents="all"
                error={translationError?.(i)}
              />
            )}
          </Stack>
          <Tooltip label="Remove example">
            <ActionIcon variant="subtle" color="scarlet" onClick={() => removeExample(i)}>
              <IconTrash size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      ))}
      <Button
        variant="sage"
        size="xs"
        leftSection={<IconPlus size={14} />}
        onClick={addExample}
        disabled={examples.length >= WORD_LIMITS.examples}
      >
        Add example
      </Button>
    </Stack>
  );
}
