import { useEffect, useState } from 'react';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Button } from '@/shared/ui/atoms/Button';
import { QuestionNav } from '@/shared/ui/molecules/QuestionNav';
import { READING_SECONDS_PER_QUESTION } from '@road-to-toeic/shared/exam/parts.js';
import { QuestionCards } from '@/features/questions/QuestionCards';
import { EXAM_QUESTIONS } from '../rules/sampleContent';

const TOTAL_SECONDS = EXAM_QUESTIONS.length * READING_SECONDS_PER_QUESTION;
const LOW_SECONDS = 30; // PROVISIONAL: from here the clock is shown as running low
const PART_NAME = 'Part 5';
const TICK_MS = 250;
const SECOND_MS = 1000;
const MINUTE_SECONDS = 60;

/**
 * Stop 5: three Part 5 questions with the exam room's own time per question.
 * @param {{onDone: () => void}} props - What submitting does.
 * @returns {JSX.Element} The demo: a start card, the running test, then the result.
 */
export function ExamDemo({ onDone }) {
  const [stage, setStage] = useState('ready');
  const [picked, setPicked] = useState({});

  /**
   * Starts, or starts again, with no answers.
   * @returns {void}
   */
  function start() {
    setPicked({});
    setStage('running');
  }

  /**
   * Shows the result.
   * @returns {void}
   */
  function finish() {
    setStage('done');
    onDone();
  }

  if (stage === 'running') return <RunningTest picked={picked} setPicked={setPicked} onFinish={finish} />;
  if (stage === 'done') return <TestResult picked={picked} onRetake={start} />;
  return (
    <div className="card lp-exam-card">
      <div className="lp-exam-title">
        <h3>Sample test</h3>
        <Badge>{PART_NAME}</Badge>
      </div>
      <p className="caption">
        {EXAM_QUESTIONS.length} questions · {clockText(TOTAL_SECONDS)}
      </p>
      <p>Answers stay hidden until you submit, as in the exam room.</p>
      <Button variant="primary" onClick={start}>
        Start the test
      </Button>
    </div>
  );
}

/**
 * The running test: clock, question numbers and one question. It submits itself when the time is up.
 * @param {{picked: object, setPicked: Function, onFinish: () => void}} props - The answers so far and what submitting does.
 * @returns {JSX.Element} The test.
 */
function RunningTest({ picked, setPicked, onFinish }) {
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const question = EXAM_QUESTIONS[index];
  const isLast = index === EXAM_QUESTIONS.length - 1;

  useEffect(() => {
    const end = Date.now() + TOTAL_SECONDS * SECOND_MS;
    const clock = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / SECOND_MS));
      setSecondsLeft(seconds);
      if (!seconds) {
        clearInterval(clock);
        onFinish();
      }
    }, TICK_MS);
    return () => clearInterval(clock);
  }, []);

  const numbers = EXAM_QUESTIONS.map((item, position) => ({
    key: item.id,
    label: item.no,
    status: position === index ? 'current' : picked[item.id] ? 'answered' : 'todo',
  }));
  return (
    <div className="lp-exam">
      <div className="lp-exam-bar">
        <span role="timer" className="lp-clock" data-low={secondsLeft <= LOW_SECONDS || undefined}>
          {clockText(secondsLeft)}
        </span>
        <QuestionNav current={index} onSelect={setIndex} items={numbers} />
      </div>
      <QuestionCards
        questions={[question]}
        resultOf={(item) => picked[item.id] && { picked: picked[item.id] }}
        onPick={(item, _, letter) => setPicked({ ...picked, [item.id]: letter })}
      />
      <div className="row lp-exam-foot">
        <Button disabled={!index} onClick={() => setIndex(index - 1)}>
          Previous
        </Button>
        <Button variant="primary" onClick={() => (isLast ? onFinish() : setIndex(index + 1))}>
          {isLast ? 'Submit test' : 'Next'}
        </Button>
      </div>
    </div>
  );
}

/**
 * The result: each question with its right answer.
 * @param {{picked: object, onRetake: () => void}} props - The answers and what "Retake" does.
 * @returns {JSX.Element} The result card.
 */
function TestResult({ picked, onRetake }) {
  const correct = EXAM_QUESTIONS.filter((item) => picked[item.id] === item.answer).length;
  return (
    <div className="card lp-exam-card">
      <div className="lp-exam-title">
        <h3>
          {correct} of {EXAM_QUESTIONS.length} correct
        </h3>
        <Badge>{PART_NAME}</Badge>
      </div>
      <ul className="lp-review">
        {EXAM_QUESTIONS.map((item) => {
          const choice = picked[item.id];
          const isRight = choice === item.answer;
          return (
            <li key={item.id} data-right={isRight}>
              <b>{item.no}</b>
              <span>
                {item.text.replace('-------', item.options[item.answer])}
                {!isRight && <small>{choice ? `You chose “${item.options[choice]}”.` : 'Left blank.'}</small>}
              </span>
              <strong aria-label={isRight ? 'Correct' : 'Wrong'}>{isRight ? '✓' : '×'}</strong>
            </li>
          );
        })}
      </ul>
      <Button onClick={onRetake}>Retake</Button>
    </div>
  );
}

/**
 * Seconds as minutes and seconds.
 * @param {number} seconds - Such as 135.
 * @returns {string} Such as "2:15".
 */
function clockText(seconds) {
  return `${Math.floor(seconds / MINUTE_SECONDS)}:${String(seconds % MINUTE_SECONDS).padStart(2, '0')}`;
}
