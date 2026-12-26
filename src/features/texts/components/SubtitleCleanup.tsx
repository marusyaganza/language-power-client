import { useState } from "react";
import { Button, Group, Text } from "@mantine/core";
import { cleanSubtitles, looksLikeSubtitles } from "../lib/subtitles";
import { characterCount } from "../lib/textForm";

interface SubtitleCleanupProps {
  body: string;
  onChange: (body: string) => void;
}

interface Cleanup {
  before: string;
  after: string;
}

const formatCount = (text: string) =>
  characterCount(text).toLocaleString("en-US");

/** Offers to turn a pasted .srt or .vtt into plain dialogue, and to undo it while the text is untouched. */
export function SubtitleCleanup({ body, onChange }: SubtitleCleanupProps) {
  const [cleanup, setCleanup] = useState<Cleanup | null>(null);
  // Undo only while the text is still what the cleanup made: after an edit it would throw the edit away.
  const done = cleanup !== null && body === cleanup.after ? cleanup : null;

  const clean = () => {
    const after = cleanSubtitles(body);
    if (!after.trim()) return;
    setCleanup({ before: body, after });
    onChange(after);
  };

  const undo = () => {
    if (!done) return;
    setCleanup(null);
    onChange(done.before);
  };

  return (
    <>
      {!done && looksLikeSubtitles(body) && (
        <Group gap="sm">
          <Button variant="default" size="xs" onClick={clean}>
            Clean up subtitles
          </Button>
          <Text size="sm" c="dimmed">
            Removes numbers, timestamps and tags, and joins lines into sentences.
          </Text>
        </Group>
      )}
      {/* Always rendered, so screen readers announce the summary when it appears. */}
      <Group gap="sm" role="status">
        {done && (
          <>
            <Text size="sm">
              Cleaned up: {formatCount(done.before)} → {formatCount(done.after)} characters.
            </Text>
            <Button variant="subtle" size="xs" onClick={undo}>
              Undo
            </Button>
          </>
        )}
      </Group>
    </>
  );
}
