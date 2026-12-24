'use client';

import { ResultChicken } from '@/features/chicken/components/ResultChicken';
import { ShareButton } from '@/features/share/components/ShareButton';
import { setShare } from '@/features/share/rules/practiceShare';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { firstOutcome } from '../rules/round';

const BADGE_OF_OUTCOME = {
  right: { tone: 'success', text: 'right first time' },
  wrong: { tone: 'danger', text: 'wrong first' },
  blank: { tone: 'danger', text: 'not answered' },
};

/**
 * The score of a round, its questions and what to do next.
 * @param {{part: number, title: string, questions: object[], results: object, onRepeatWrong: Function, onNewQuestions: Function}} props
 * @returns {JSX.Element} The result.
 */
export function RoundResult({ part, title, questions, results, onRepeatWrong, onNewQuestions }) {
  const outcomes = questions.map((question) => firstOutcome(question, results));
  const rightCount = outcomes.filter((outcome) => outcome === 'right').length;
  const wrongCount = outcomes.filter((outcome) => outcome === 'wrong').length;
  const blankCount = outcomes.filter((outcome) => outcome === 'blank').length;

  const share = setShare({ questions, resultOf: (question) => results[question.id], place: null, part });

  return (
    <div className="exam-result practice-result">
      <div className="exam-result-summary">
        <ResultChicken
          situation={rightCount === questions.length ? 'examPerfect' : 'setDone'}
          renderAction={(bubble) => <ShareButton share={share} bubble={bubble} label="Share my result" />}
        />
        <Card className="exam-score">
          <span className="eyebrow">{title}</span>
          <b className="exam-score-big">
            {rightCount}/{questions.length}
          </b>
          <span className="caption">right first time</span>
          {blankCount > 0 && <p className="caption">{blankCount} not answered.</p>}
        </Card>
      </div>
      <Card className="review-card">
        <span className="eyebrow">Questions in this round</span>
        <div className="exam-review">
          {questions.map((question, index) => (
            <QuestionRow
              key={question.id}
              question={question}
              outcome={outcomes[index]}
              firstPicked={results[question.id]?.firstPicked}
            />
          ))}
        </div>
      </Card>
      <div className="exam-actions">
        {wrongCount > 0 && (
          <Button variant="primary" onClick={onRepeatWrong}>
            Practise the wrong ones · {wrongCount}
          </Button>
        )}
        <Button variant={wrongCount > 0 ? undefined : 'primary'} onClick={onNewQuestions}>
          New questions
        </Button>
        <Button href="/practice">Choose another Part</Button>
      </div>
    </div>
  );
}

/**
 * How one question went. An unanswered question keeps its answer hidden: it can come again.
 * @param {{question: object, outcome: string, firstPicked?: string}} props - The question and its first choice.
 * @returns {JSX.Element} The row.
 */
function QuestionRow({ question, outcome, firstPicked }) {
  const badge = BADGE_OF_OUTCOME[outcome];
  return (
    <div className="exam-review-row">
      <span className="exam-review-no">{question.no}</span>
      <Badge tone={badge.tone}>{badge.text}</Badge>
      {firstPicked && (
        <span className="caption">
          First answer {firstPicked} · Correct answer {question.answer}
        </span>
      )}
    </div>
  );
}
