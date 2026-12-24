import { Badge } from '@/shared/ui/atoms/Badge';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { ChickBubble } from '@/shared/ui/molecules/ChickBubble';
import { QuestionCards } from '@/features/questions/QuestionCards';
import { EXAM_QUESTIONS, LISTENING_QUESTION } from '../rules/sampleContent';
import { PACE, ignore } from './pace';

const WAVE = Array.from({ length: 28 }, (_, bar) => ({
  height: 6 + ((bar * 7) % 11) * 2, // clean-code-ok: a drawing
  animationDelay: `${bar * -90}ms`,
})); // clean-code-ok: a drawing
const WAVE_ICON = 18;
const EXAM_CHIPS = Array.from({ length: 24 }, (_, position) => 101 + position); // clean-code-ok: Part 5 numbers of a real paper
const SAMPLE_RESULT = [
  { label: 'Part 5', percent: 80 }, // clean-code-ok: a sample
  { label: 'Part 6', percent: 62 }, // clean-code-ok: a sample
  { label: 'Part 7', percent: 71 }, // clean-code-ok: a sample
]; // clean-code-ok: sample result, labelled as one

export const PRACTICE_SCENES = {
  'angry-chicken': {
    tone: 'rose',
    // Faces only: nobody who only reads the welcome page gets insulted.
    steps: [
      { ms: PACE.step, caption: 'Answer a question', mood: 'kind' },
      { ms: PACE.read, caption: 'Wrong? It gets angry', mood: 'angry', isTelling: true },
      { ms: PACE.step, caption: 'Right at last', mood: 'smug' },
    ],
    draw: ({ mood }) => (
      <div className="sc-pane">
        <ChickBubble mood={mood} />
      </div>
    ),
  },
  'listening-practice': {
    tone: 'mint',
    steps: [
      { ms: PACE.read, caption: 'Play the recording', target: '.answer-option:nth-of-type(2)' },
      { ms: PACE.step, caption: 'Wrong? Listen again', target: '.answer-option:nth-of-type(1)', picked: 'B', tries: 1 },
      { ms: PACE.read, caption: 'Try until it is right', picked: 'A', tries: 2, isTelling: true },
    ],
    draw: ({ picked, tries }) => (
      <div className="sc-pane">
        <div className="sc-wave" data-on={picked !== LISTENING_QUESTION.answer || undefined}>
          <span className="sc-play">
            <Icon name="speaker" size={WAVE_ICON} />
          </span>
          {WAVE.map((bar) => (
            <i key={bar.animationDelay} style={bar} />
          ))}
        </div>
        <QuestionCards
          questions={[LISTENING_QUESTION]}
          letters={['A', 'B', 'C']}
          resultOf={() => resultOf(LISTENING_QUESTION, picked, tries)}
          onPick={ignore}
          practice
        />
      </div>
    ),
  },
  dictation: {
    tone: 'peach',
    steps: [
      { ms: PACE.quick, caption: 'Type what you hear', typed: 'Probably', isTyping: true },
      { ms: PACE.quick, caption: 'Type what you hear', target: '.btn', typed: 'Probably in Friday', isTyping: true },
      { ms: PACE.read, caption: 'See the word you missed', wrong: 'in', isTelling: true },
      { ms: PACE.read, caption: 'Fix it by ear', typed: 'Probably on Friday', isRight: true },
    ],
    draw: ({ typed, wrong, isTyping, isRight }) => (
      <div className="sc-pane">
        <div className="dictation-field sc-type">
          {wrong ? (
            <>
              Probably <span className="dictation-bad">{wrong}</span> Friday
            </>
          ) : (
            typed
          )}
          {isTyping && <i className="sc-caret" />}
        </div>
        <div className="row">
          <Button variant="primary" size="sm">
            Check
          </Button>
          {wrong && <span className="dictation-verdict is-bad">⚠ Not quite right</span>}
          {isRight && <span className="dictation-verdict is-ok">✓ Correct</span>}
        </div>
      </div>
    ),
  },
  'grammar-and-reading': {
    tone: 'lilac',
    steps: [
      { ms: PACE.step, caption: 'Read the question', target: '.answer-option:nth-of-type(1)' },
      { ms: PACE.step, caption: 'Marked at once', target: '.answer-option:nth-of-type(2)', picked: 'A', tries: 1 },
      { ms: PACE.read, caption: 'Change it until it is right', picked: 'B', tries: 2 },
    ],
    draw: ({ picked, tries }) => (
      <div className="sc-pane">
        <QuestionCards
          questions={[EXAM_QUESTIONS[0]]}
          resultOf={() => resultOf(EXAM_QUESTIONS[0], picked, tries)}
          onPick={ignore}
          practice
        />
      </div>
    ),
  },
  'practice-by-part': {
    tone: 'sky',
    steps: [
      { ms: PACE.step, caption: 'Pick a Part', target: '.paper-section:nth-of-type(2) .btn' },
      { ms: PACE.read, caption: 'Random questions, marked at once', picked: 'B', tries: 1, isTelling: true },
    ],
    draw: ({ picked, tries }) => (
      <div className="sc-pane">
        {picked ? (
          <QuestionCards
            questions={[EXAM_QUESTIONS[0]]}
            resultOf={() => resultOf(EXAM_QUESTIONS[0], picked, tries)}
            onPick={ignore}
            practice
          />
        ) : (
          SAMPLE_RESULT.map(({ label }) => (
            <div key={label} className="paper-section">
              <b>{label}</b>
              <Button size="sm">Practise</Button>
            </div>
          ))
        )}
      </div>
    ),
  },
  'exam-room': {
    tone: 'rose',
    steps: [
      { ms: PACE.quick, caption: 'The clock is running', clock: '75:00', answered: 2 },
      { ms: PACE.quick, caption: 'Answers stay hidden', clock: '52:18', answered: 9, isTelling: true }, // clean-code-ok: a sample
      { ms: PACE.quick, caption: 'Answers stay hidden', clock: '31:40', answered: 17 }, // clean-code-ok: a sample
      { ms: PACE.quick, caption: 'Submit when you are done', target: '.btn', clock: '08:05', answered: 24 }, // clean-code-ok: a sample
      { ms: PACE.read, caption: 'Results by Part', clock: '00:00', isDone: true },
    ],
    draw: ({ clock, answered, isDone }) => (
      <div className="sc-pane">
        <div className="sc-exam-top">
          <strong className="lp-clock">{clock}</strong>
          {isDone ? (
            <Badge>Sample result</Badge>
          ) : (
            <Button variant="primary" size="sm">
              Submit test
            </Button>
          )}
        </div>
        {isDone ? <SampleResult /> : <AnswerChips answered={answered} />}
      </div>
    ),
  },
};

/**
 * An answered question as the practice screens describe it.
 * @param {object} question - The question.
 * @param {string} [picked] - The chosen letter.
 * @param {number} [tries] - Which try this is.
 * @returns {object|null} The result, or null before an answer.
 */
function resultOf(question, picked, tries) {
  return picked ? { picked, correct: picked === question.answer, tries } : null;
}

/**
 * Question numbers, the answered ones filled.
 * @param {{answered: number}} props - How many are answered.
 * @returns {JSX.Element} The grid.
 */
function AnswerChips({ answered }) {
  return (
    <div className="sc-chips">
      {EXAM_CHIPS.map((no, position) => (
        <span key={no} data-on={position < answered || undefined}>
          {no}
        </span>
      ))}
    </div>
  );
}

/**
 * A made-up result, one bar per Part.
 * @returns {JSX.Element} The bars.
 */
function SampleResult() {
  return (
    <div className="sc-rows">
      {SAMPLE_RESULT.map(({ label, percent }) => (
        <div key={label} className="sc-bar">
          <b>{label}</b>
          <span>
            <i style={{ width: `${percent}%` }} />
          </span>
        </div>
      ))}
    </div>
  );
}
