import { Button, Group, Select, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useAuthConfig } from "@/features/auth";
import { HelpLabel } from "@/shared/components/HelpLabel";
import { preventSubmitWhileComposing } from "@/shared/lib/ime";
import { canGenerateExample, exampleRequest, withGeneratedExample } from "../lib/exampleGeneration";
import { canTranslateExample, translationRequest, withTranslation } from "../lib/exampleTranslation";
import { isApiError } from "@/api/errors";
import { partOfSpeechOptions, wordFormValidation, type WordFormMode, type WordFormValues } from "../lib/wordForm";
import { AudioGenerator } from "./AudioGenerator";
import { DefsEditor } from "./DefsEditor";
import { ImageChooser } from "./ImageChooser";
import { useGenerateExample, useTranslateExample } from "../queries";
import { ExampleLimit } from "./ExampleLimit";
import { ExamplesEditor } from "./ExamplesEditor";
import { GenerateExampleButton } from "./GenerateExampleButton";
import { TranslateExampleButton } from "./TranslateExampleButton";

const AUDIO_URL_HELP =
  "A link to the word's pronunciation. Listen & Type only uses words that have one, so add it to practice " +
  "this word there. Other games let you play it after you answer.";
const IMG_URL_HELP =
  "A link to a picture of the word. Name the Picture only uses words that have one, so add it to practice " +
  "this word there. Other games show it after you answer.";

interface WordFormProps {
  /** `create` also asks for the word, part of speech and transcription. */
  mode: WordFormMode;
  /** The word's language, which sets the part-of-speech choices. */
  language: string;
  /** The saved word's id, in `edit` mode: its image can then be searched for. */
  wordId?: number;
  /** The word's other forms (a dictionary word's inflections), so AI examples that use them count. */
  stems?: string[];
  /** Read once on mount; remount with a new `key` to edit a different word. */
  initialValues: WordFormValues;
  showTranslations: boolean;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (values: WordFormValues) => void;
  /** Gets whether the form was changed, so the caller can ask before discarding it. */
  onCancel?: (isDirty: boolean) => void;
}

export function WordForm({
  mode,
  language,
  wordId,
  stems = [],
  initialValues,
  showTranslations,
  submitLabel,
  isPending,
  onSubmit,
  onCancel,
}: WordFormProps) {
  const form = useForm<WordFormValues>({ initialValues, validate: wordFormValidation(mode, language) });
  const { values } = form;
  const { data: config } = useAuthConfig();
  const generateExample = useGenerateExample();
  const translateExample = useTranslateExample();
  const translates = Boolean(config?.example_translation) && showTranslations;

  function handleGenerateExample(defIndex: number) {
    generateExample.mutate(
      { request: exampleRequest(values, language, stems, defIndex), defIndex },
      // The examples as they are when the answer comes, in case they were edited meanwhile.
      { onSuccess: (example) => form.setFieldValue("examples", withGeneratedExample(form.getValues().examples, example)) },
    );
  }

  function handleTranslateExample(index: number) {
    const request = translationRequest(values, language, index);
    translateExample.mutate(
      { request, index },
      // The examples as they are when the answer comes, in case they were edited meanwhile.
      {
        onSuccess: ({ translation }) =>
          form.setFieldValue("examples", withTranslation(form.getValues().examples, index, request.text, translation)),
      },
    );
  }

  /** The error of the last translation asked for, under its example's field. */
  function translationError(index: number) {
    if (!translateExample.isError || translateExample.variables?.index !== index) return null;
    const { error } = translateExample;
    // The server's messages say what happened: no usable translation (422), the AI busy or down.
    return isApiError(error) && error.kind === "http" ? error.message : "Couldn't translate this example";
  }

  return (
    <form onSubmit={form.onSubmit(onSubmit)} onKeyDown={preventSubmitWhileComposing}>
      <Stack gap="lg">
        {mode === "create" && (
          <>
            <TextInput label="Word" withAsterisk {...form.getInputProps("name")} />
            <Select label="Part of speech" data={partOfSpeechOptions(language)} withAsterisk {...form.getInputProps("fl")} />
            <TextInput label="Transcription" placeholder="Optional" {...form.getInputProps("transcription")} />
          </>
        )}

        <Stack gap={4}>
          <DefsEditor
            defs={values.defs}
            mainIndex={values.mainDefIndex}
            onDefsChange={(defs) => form.setFieldValue("defs", defs)}
            onMainIndexChange={(index) => form.setFieldValue("mainDefIndex", index)}
            defAction={
              config?.example_generation
                ? (i) => (
                    <GenerateExampleButton
                      number={i + 1}
                      loading={generateExample.isPending && generateExample.variables?.defIndex === i}
                      // One at a time: two at once would be written without knowing about each other.
                      disabled={generateExample.isPending || !canGenerateExample(values, i)}
                      onClick={() => handleGenerateExample(i)}
                    />
                  )
                : undefined
            }
          />
          {form.errors.defs && (
            <Text c="red" size="sm">
              {form.errors.defs}
            </Text>
          )}
        </Stack>

        <Stack gap={4}>
          <ExamplesEditor
            examples={values.examples}
            onExamplesChange={(examples) => {
              form.setFieldValue("examples", examples);
              // An error belongs to the example as it was: editing the examples clears it.
              if (translateExample.isError) translateExample.reset();
            }}
            hideTranslation={!showTranslations}
            translationAction={
              translates
                ? (i) =>
                    canTranslateExample(values, i) && (
                      <TranslateExampleButton
                        number={i + 1}
                        loading={translateExample.isPending && translateExample.variables?.index === i}
                        // One at a time, like examples: the answer goes to the row it was asked for.
                        disabled={translateExample.isPending}
                        onClick={() => handleTranslateExample(i)}
                      />
                    )
                : undefined
            }
            translationError={translates ? translationError : undefined}
          />
          <ExampleLimit language={language} />
          {form.errors.examples && (
            <Text c="red" size="sm">
              {form.errors.examples}
            </Text>
          )}
        </Stack>

        {/* Edit only: create the word first, then generate its audio here. */}
        {mode === "edit" && (
          <AudioGenerator
            language={language}
            name={values.name}
            audioUrl={values.audioUrl}
            preview={values.audioPreview}
            onGenerated={(audio) => form.setValues({ audioToken: audio.token, audioPreview: audio.preview })}
            onUndo={() => form.setValues({ audioToken: null, audioPreview: null })}
          />
        )}
        {/* While generated audio waits to be saved, it replaces the link; Undo brings the link back. */}
        {values.audioToken === null && (
          <TextInput label={<HelpLabel label="Audio URL" help={AUDIO_URL_HELP} />} placeholder="Optional" {...form.getInputProps("audioUrl")} />
        )}
        {/* Edit only, like audio: a picked image waits here until Save, in place of the link; Undo brings the link back. */}
        {mode === "edit" && wordId !== undefined && (
          <ImageChooser
            wordId={wordId}
            imgUrl={values.imgUrl}
            preview={values.imgPreview}
            onPick={(imgPick, imgPreview) => form.setValues({ imgPick, imgPreview })}
            onUndo={() => form.setValues({ imgPick: null, imgPreview: null })}
          />
        )}
        {values.imgPick === null && (
          <TextInput label={<HelpLabel label="Image URL" help={IMG_URL_HELP} />} placeholder="Optional" {...form.getInputProps("imgUrl")} />
        )}
        <TextInput label="Image description" placeholder="Optional" {...form.getInputProps("imgDesc")} />
        <Textarea label="Etymology" placeholder="Optional" autosize minRows={2} {...form.getInputProps("etymology")} />
        <Textarea label="Notes" placeholder="Optional" autosize minRows={2} {...form.getInputProps("notes")} />

        <Group justify="flex-end">
          {onCancel && (
            <Button variant="default" onClick={() => onCancel(form.isDirty())}>
              Cancel
            </Button>
          )}
          <Button type="submit" loading={isPending}>
            {submitLabel}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
