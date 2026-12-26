import { useEffect } from "react";
import { Button, Group, Select, Stack, Textarea, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { languageOptionLabel, useLanguage } from "@/context/language";
import { preventSubmitWhileComposing } from "@/shared/lib/ime";
import { characterCount, TEXT_LIMITS, textFormValidation, type TextFormMode, type TextFormValues } from "../lib/textForm";
import { SubtitleCleanup } from "./SubtitleCleanup";

interface TextFormProps {
  /** `create` also asks for the language; a saved text's language can't change. */
  mode: TextFormMode;
  /** Read once on mount: the page gives the form `key={text.id}`, so another text gets a fresh form. */
  initialValues: TextFormValues;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (values: TextFormValues) => void;
  onCancel: () => void;
  /** Whether the form differs from `initialValues`, for asking before leaving. */
  onDirtyChange: (dirty: boolean) => void;
}

export function TextForm({ mode, initialValues, submitLabel, isPending, onSubmit, onCancel, onDirtyChange }: TextFormProps) {
  const form = useForm<TextFormValues>({ initialValues, validate: textFormValidation });
  const { SUPPORTED_LANGUAGES } = useLanguage();
  const dirty = form.isDirty();

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const length = characterCount(form.values.body);

  return (
    <form onSubmit={form.onSubmit(onSubmit)} onKeyDown={preventSubmitWhileComposing}>
      <Stack gap="lg">
        <TextInput label="Title" placeholder="Optional" {...form.getInputProps("title")} />
        {mode === "create" && (
          <Select
            label="Language"
            description="Words you click in the text are looked up in this language."
            data={SUPPORTED_LANGUAGES.map((option) => ({ value: option.value, label: languageOptionLabel(option) }))}
            allowDeselect={false}
            withAsterisk
            {...form.getInputProps("language")}
          />
        )}
        <Stack gap="xs">
          <Textarea
            label="Text"
            description={`Subtitles, lyrics, a dialogue: plain text, line breaks kept. ${length.toLocaleString("en-US")} / ${TEXT_LIMITS.body.toLocaleString("en-US")} characters.`}
            withAsterisk
            autosize
            minRows={10}
            {...form.getInputProps("body")}
          />
          <SubtitleCleanup body={form.values.body} onChange={(body) => form.setFieldValue("body", body)} />
        </Stack>
        <Group justify="flex-end">
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            {submitLabel}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
