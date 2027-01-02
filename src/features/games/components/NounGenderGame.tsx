import type { GamePlayerProps } from "../lib/gamePlayer";
import { genderLabel } from "../lib/genderArticles";
import { decodeGenderAnswer } from "../lib/genderAnswer";
import { gameSessionSchema, nounGenderQuestionSchema } from "../schemas";
import { AnswerGame } from "./AnswerGame";
import { GenderAnswer } from "./GenderAnswer";
import { WordPrompt } from "./WordPrompt";

const sessionSchema = gameSessionSchema(nounGenderQuestionSchema);

/** "both" -> "Masculine and Feminine", as the tiles name them. */
const describeGenders = (answer: string) => decodeGenderAnswer(answer).map(genderLabel).join(" and ");

/** Noun Gender (`gender`): see the noun, tick its gender (or both). */
export function NounGenderGame(props: GamePlayerProps) {
  return (
    <AnswerGame
      {...props}
      sessionSchema={sessionSchema}
      // The question shows the word, so hearing it gives nothing away.
      autoPlay="start"
      renderPrompt={(question) => <WordPrompt word={question.question} />}
      renderAnswer={(input, question) => (
        <GenderAnswer
          {...input}
          options={question.options}
          language={props.language}
          label={`Gender of ${question.question}`}
        />
      )}
      // The tiles mark the correct genders.
      showCorrectAnswer={false}
      describeAnswer={describeGenders}
    />
  );
}
