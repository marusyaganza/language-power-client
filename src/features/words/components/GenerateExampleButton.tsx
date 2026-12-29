import { ActionIcon, Tooltip } from "@mantine/core";
import { IconSparkles } from "@tabler/icons-react";

interface GenerateExampleButtonProps {
  /** The definition's number, from 1, for its name. */
  number: number;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}

/** Next to a definition: asks AI for an example sentence in that sense. Clicking again gives another. In beta. */
export function GenerateExampleButton({ number, loading, disabled, onClick }: GenerateExampleButtonProps) {
  return (
    <Tooltip label="Write an example with AI (beta): check it before saving">
      <ActionIcon
        variant="subtle"
        loading={loading}
        disabled={disabled}
        onClick={onClick}
        aria-label={`Write an example with AI for definition ${number}`}
      >
        <IconSparkles size={16} />
      </ActionIcon>
    </Tooltip>
  );
}
