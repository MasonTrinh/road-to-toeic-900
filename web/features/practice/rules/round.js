// Rules of one practice round. No React; tested by: npm run test:practice-round.

// The .js extension and relative path are required: Node runs this file directly in the test.
import { formQuestions } from '@road-to-toeic/shared/exam/paper.js';

/** Questions a learner can ask for; the first is the default. */
export const ROUND_SIZES = [10, 20];

/** Part 2: the only one that reads a question aloud before the choices. */
const SPOKEN_QUESTION_PART = 2;
/** Part 6: its questions are the numbered blanks of a passage. */
const BLANKS_PART = 6;
const SPOKEN_CHOICE = /^\(?([A-D])[.)]\s*/;
const QUESTION_NUMBER_LINE = /^Number \d+/i;
const SPEAKER_LINE = /^[MW]-[A-Z][a-z]$/;
// "[47, 48]" in a script marks where the answers of the original questions are.
const ANSWER_MARK = /\[\d+(?:,\s*\d+)*\]\s*/g;

/**
 * The questions of a round in order, numbered from 1.
 * @param {object[]} sets - question sets as stored in a test paper
 * @returns {object[]} questions the practice screen can show
 */
export function roundQuestions(sets) {
  return formQuestions({ sets }).map((question, index) => ({
    ...question,
    no: index + 1,
    // The passage is a picture with the paper's own numbers in its blanks, so the question names its blank.
    stem: question.part === BLANKS_PART && !question.stem ? `Blank ${question.no}` : question.stem,
    transcript: transcriptOf(question),
  }));
}

/**
 * The results after one more answer.
 * @param {object} results - by question id
 * @param {{ id: string, answer: string }} question - the answered question
 * @param {string} picked - the chosen letter
 * @returns {object} new results; `firstPicked` keeps the first choice, which is what the round is scored on
 */
export function withAnswer(results, question, picked) {
  const previous = results[question.id];
  return {
    ...results,
    [question.id]: {
      firstPicked: previous?.firstPicked ?? picked,
      picked,
      correct: picked === question.answer,
      tries: (previous?.tries ?? 0) + 1,
    },
  };
}

/**
 * How a question went at the first choice.
 * @param {{ id: string, answer: string }} question - of the round
 * @param {object} results - by question id
 * @returns {'right'|'wrong'|'blank'} the outcome
 */
export function firstOutcome(question, results) {
  const firstPicked = results[question.id]?.firstPicked;
  if (!firstPicked) return 'blank';
  return firstPicked === question.answer ? 'right' : 'wrong';
}

/**
 * The sets with a question answered wrong at first, whole, so a passage or recording keeps all its questions.
 * @param {object[]} sets - of the round
 * @param {object} results - by question id
 * @returns {object[]} the sets to practise again
 */
export function setsToRepeat(sets, results) {
  return sets.filter((set) => set.questions.some((question) => firstOutcome(question, results) === 'wrong'));
}

/**
 * The transcript in the form the practice screens read: by choice for Parts 1 and 2, one text for Parts 3 and 4.
 * @param {{ part: number, script: ?{ text: string }[] }} question - from formQuestions
 * @returns {string|object|null} null for a reading question
 */
function transcriptOf({ part, script }) {
  if (!script) return null;
  const lines = script.map((line) => line.text.replace(ANSWER_MARK, '').trim());
  if (part > SPOKEN_QUESTION_PART) return lines.join('\n');
  const transcript = {};
  for (const line of lines) {
    const letter = line.match(SPOKEN_CHOICE)?.[1];
    if (letter) transcript[letter] = line.replace(SPOKEN_CHOICE, '');
    else if (
      part === SPOKEN_QUESTION_PART &&
      !transcript.A &&
      !QUESTION_NUMBER_LINE.test(line) &&
      !SPEAKER_LINE.test(line)
    )
      transcript.Q = [transcript.Q, line].filter(Boolean).join(' ');
  }
  return transcript;
}
