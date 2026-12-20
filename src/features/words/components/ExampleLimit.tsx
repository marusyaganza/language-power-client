import { Text } from "@mantine/core";
import { SUPPORTED_LANGUAGES } from "@/context/language";
import { useAuthConfig } from "@/features/auth";
import { exampleLimitText } from "../lib/exampleGeneration";
import { useExampleLimits } from "../queries";

/** "4 of 5 Spanish AI examples left" on the demo; nothing where AI examples aren't limited or are off. */
export function ExampleLimit({ language }: { language: string }) {
  const { data: config } = useAuthConfig();
  const limited = (config?.example_generation ?? false) && config?.examples_per_language != null;
  const { data } = useExampleLimits(limited);
  const languageLabel = SUPPORTED_LANGUAGES.find((l) => l.value === language)?.label ?? language;
  const left = data?.examples_left[language];
  const text = data ? exampleLimitText(left, data.limit, languageLabel) : null;
  if (!limited || text === null) return null;

  return (
    <Text size="xs" c={left === 0 ? "rose" : "dimmed"} aria-live="polite">
      {text}
    </Text>
  );
}
