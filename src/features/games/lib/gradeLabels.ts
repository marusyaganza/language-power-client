import type { AnswerGrade } from "../schemas";
import type { Feedback } from "./gameReducer";

/** How a grade is shown to the player. */
export const GRADE_LABELS: Record<AnswerGrade, string> = { correct: "Correct", close: "Almost", wrong: "Not quite" };

/**
 * What a screen reader says once an answer is graded: the grade, and after a miss the expected answer,
 * as `describeAnswer` words it (the gender game sends "both", read as "Masculine and Feminine").
 */
export function feedbackAnnouncement(
  feedback: Feedback,
  describeAnswer: (answer: string) => string = (answer) => answer,
): string {
  const grade = GRADE_LABELS[feedback.grade];
  if (feedback.grade === "correct" || !feedback.correctAnswer) return grade;
  return `${grade}. The answer was ${describeAnswer(feedback.correctAnswer)}.`;
}
