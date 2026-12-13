import { TextInput } from "@mantine/core";
import { GRADE_LABELS } from "../lib/gradeLabels";
import type { AnswerInputProps } from "./AnswerGame";
import classes from "./TextAnswer.module.css";

/** The player types the answer. */
export function TextAnswer({ value, onChange, feedback }: AnswerInputProps) {
  return (
    <TextInput
      value={value}
      onChange={(e) => onChange(e.currentTarget.value)}
      disabled={feedback !== null}
      data-grade={feedback?.grade}
      classNames={{ input: classes.answer }}
      aria-label="Your answer"
      // Always rendered, so the grade appearing doesn't push the button down.
      description={feedback ? GRADE_LABELS[feedback.grade] : "\u00a0"}
      inputWrapperOrder={["label", "input", "description", "error"]}
      size="md"
      // Each question renders a new input: focus goes to it so the player can type at once, and on feedback
      // it moves to Continue (QuestionView). Without it, focus falls to the page after every question.
      // eslint-disable-next-line jsx-a11y-x/no-autofocus
      autoFocus
      autoComplete="off"
      w="100%"
    />
  );
}
