import { Button, Group, Paper, Text } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import type { Phrase, PhraseSelection } from "../lib/selection";
import classes from "./PhraseBar.module.css";

interface PhraseBarProps {
  selection: PhraseSelection | null;
  onSave: (phrase: Phrase) => void;
}

/**
 * The selected phrase and its Save button, fixed at the bottom of the page. At the bottom rather than by the
 * selection, so it never covers a phone's own selection menu. Its text is announced as it changes.
 */
export function PhraseBar({ selection, onSave }: PhraseBarProps) {
  return (
    // Always there, so a screen reader hears what goes in it; empty and hidden without a selection.
    <div className={classes.anchor} aria-live="polite">
      {selection && (
        <Paper withBorder shadow="md" p="sm" className={classes.bar}>
          {"phrase" in selection ? (
            <Group gap="sm" wrap="nowrap" justify="space-between">
              <Text lineClamp={2} style={{ minWidth: 0 }}>
                <span className="app-label">Selected </span>
                {selection.phrase.text}
              </Text>
              <Button
                leftSection={<IconPlus size={16} />}
                // Keep the selection: pressing a button would otherwise clear it before the click.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onSave(selection.phrase)}
                style={{ flexShrink: 0 }}
              >
                Save phrase
              </Button>
            </Group>
          ) : (
            <Text size="sm">{selection.error}</Text>
          )}
        </Paper>
      )}
    </div>
  );
}
