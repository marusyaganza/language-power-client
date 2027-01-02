import { describe, expect, it } from "vitest";
import { feedbackAnnouncement } from "./gradeLabels";

const feedback = { sessionComplete: false };

describe("feedbackAnnouncement", () => {
  it("says only the grade for a correct answer", () => {
    expect(feedbackAnnouncement({ ...feedback, grade: "correct", correctAnswer: null })).toBe("Correct");
  });

  it("adds the expected answer after a miss", () => {
    expect(feedbackAnnouncement({ ...feedback, grade: "wrong", correctAnswer: "la casa" })).toBe(
      "Not quite. The answer was la casa.",
    );
    expect(feedbackAnnouncement({ ...feedback, grade: "close", correctAnswer: "casa" })).toBe(
      "Almost. The answer was casa.",
    );
  });

  it("words the answer as the game asks", () => {
    const announced = feedbackAnnouncement({ ...feedback, grade: "wrong", correctAnswer: "both" }, () => "Masculine and Feminine");
    expect(announced).toBe("Not quite. The answer was Masculine and Feminine.");
  });

  it("says only the grade when the backend sends no answer", () => {
    expect(feedbackAnnouncement({ ...feedback, grade: "wrong", correctAnswer: null })).toBe("Not quite");
  });
});
