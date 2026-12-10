import { useState } from "react";
import { ActionIcon, Card, Flex, Group, Image, Stack, Text, Tooltip, UnstyledButton } from "@mantine/core";
import { IconBook, IconBookmark, IconBookmarkFilled, IconEdit, IconFlame, IconTrash, IconVolume } from "@tabler/icons-react";
import type { Word } from "../schemas";
import { formatTranscription } from "../lib/transcription";
import { ExampleList } from "@/shared/components/ExampleList";
import classes from "./WordCard.module.css";

const STEM_PREVIEW_COUNT = 5;

interface WordCardProps {
  word: Word;
  onSave?: (word: Word) => void;
  onEdit?: (word: Word) => void;
  onDelete?: (word: Word) => void;
  isSaving?: boolean;
}

export function WordCard({ word, onSave, onEdit, onDelete, isSaving }: WordCardProps) {
  const [showAllStems, setShowAllStems] = useState(false);

  const visibleStems = showAllStems ? word.stems : word.stems.slice(0, STEM_PREVIEW_COUNT);
  const hiddenStemCount = word.stems.length - STEM_PREVIEW_COUNT;

  function playAudio() {
    if (!word.audio_url) return;
    new Audio(word.audio_url).play().catch(() => {});
  }

  return (
    <Card p="lg" className={`app-frame ${classes.card}`}>
      <Stack gap="md">
        <Flex direction={{ base: "column", sm: "row" }} align="flex-start" gap="lg">
          <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
            <Group gap="sm" align="center" wrap="wrap">
              <Text component="h2" m={0} className={classes.name}>
                {word.name}
              </Text>
              {word.fl && <span className={classes.tag}>{word.fl}</span>}
              {word.transcription && (
                <span className={classes.transcription}>{formatTranscription(word.transcription, word.language)}</span>
              )}
              {word.audio_url && (
                <ActionIcon variant="subtle" size="sm" onClick={playAudio} aria-label="Play pronunciation">
                  <IconVolume size={16} />
                </ActionIcon>
              )}
              {word.offensive && (
                <span className={classes.offensive}>
                  <IconFlame size={13} stroke={2} aria-hidden />
                  offensive
                </span>
              )}
            </Group>

            <ol className={classes.defs}>
              {word.defs.map((def, i) => (
                <li key={i} className={classes.def}>
                  <span className={classes.defIcon} aria-hidden>
                    <IconBook size={15} stroke={1.75} />
                  </span>
                  <Text size="md">{def}</Text>
                </li>
              ))}
            </ol>

            {word.examples.length > 0 && (
              <Stack gap={6}>
                <span className="app-label">Examples</span>
                <ExampleList examples={word.examples} />
              </Stack>
            )}

            {word.etymology && (
              <Stack gap={6}>
                <span className="app-label">Etymology</span>
                <Text size="sm" className={classes.longText}>
                  {word.etymology}
                </Text>
              </Stack>
            )}

            {word.notes && (
              <Stack gap={6}>
                <span className="app-label">Notes</span>
                <Text size="sm" className={classes.longText}>
                  {word.notes}
                </Text>
              </Stack>
            )}
          </Stack>

          {word.img_url && (
            <Stack gap={6} className={classes.figure}>
              <Image src={word.img_url} alt={word.img_desc ?? word.name} fit="contain" className={classes.image} />
              {word.img_desc && <Text className={classes.caption}>{word.img_desc}</Text>}
            </Stack>
          )}
        </Flex>

        {(word.stems.length > 0 || onSave || onEdit || onDelete) && (
          <Group justify="space-between" align="center" wrap="wrap" gap="xs" className={classes.footer}>
            <Group gap={6} wrap="wrap">
              {visibleStems.map((stem, i) => (
                <span key={i} className={classes.stem}>
                  {stem}
                </span>
              ))}
              {hiddenStemCount > 0 && (
                <UnstyledButton className="app-label" onClick={() => setShowAllStems((v) => !v)}>
                  {showAllStems ? "less" : `+${hiddenStemCount} forms`}
                </UnstyledButton>
              )}
            </Group>

            <Group gap={4} ml="auto">
              {onSave && (
                <Tooltip label={word.saved ? "In your vocabulary" : "Save to vocabulary"}>
                  <ActionIcon
                    variant={word.saved ? "light" : "subtle"}
                    color={word.saved ? "olive" : "gray"}
                    disabled={isSaving}
                    onClick={word.saved ? undefined : () => onSave(word)}
                    aria-label={word.saved ? "Already saved" : "Save to vocabulary"}
                  >
                    {word.saved ? <IconBookmarkFilled size={18} /> : <IconBookmark size={18} />}
                  </ActionIcon>
                </Tooltip>
              )}
              {onEdit && (
                <Tooltip label="Edit">
                  <ActionIcon variant="subtle" onClick={() => onEdit(word)} aria-label="Edit word">
                    <IconEdit size={18} />
                  </ActionIcon>
                </Tooltip>
              )}
              {onDelete && (
                <Tooltip label="Delete">
                  <ActionIcon variant="subtle" color="scarlet" onClick={() => onDelete(word)} aria-label="Delete word">
                    <IconTrash size={18} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          </Group>
        )}
      </Stack>
    </Card>
  );
}
