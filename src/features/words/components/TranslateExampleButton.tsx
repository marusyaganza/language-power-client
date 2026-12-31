import { ActionIcon, Tooltip } from "@mantine/core";
import { IconLanguage } from "@tabler/icons-react";

interface TranslateExampleButtonProps {
  /** The example's number, from 1, for its name. */
  number: number;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}

/** In an empty translation field: asks AI to translate the example into English. */
export function TranslateExampleButton({ number, loading, disabled, onClick }: TranslateExampleButtonProps) {
  return (
    <Tooltip label="Translate with AI: check it before saving">
      <ActionIcon
        variant="subtle"
        loading={loading}
        disabled={disabled}
        onClick={onClick}
        aria-label={`Translate example ${number} with AI`}
      >
        <IconLanguage size={16} />
      </ActionIcon>
    </Tooltip>
  );
}
