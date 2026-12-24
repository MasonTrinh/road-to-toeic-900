'use client';

import { CHICKEN_OFF } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { PERCENT_MAX } from '@road-to-toeic/shared/customer.js';
import { useChickenHeat } from '@/features/settings/chickenSettings';
import { Card } from '@/shared/ui/atoms/Card';
import { Progress } from '@/shared/ui/atoms/Progress';
import { ChickBubble } from '@/shared/ui/molecules/ChickBubble';
import { verdictFor } from '../rules/friendText';
import { ShareButton } from './ShareButton';

/**
 * The friend's result next to the sender's.
 * @param {{mine: object, theirs: object, senderName: string, share: object, children: any}} props - a result is
 *   `{ score: { correct, count }, picked?, results?, sections? }`; `share` sends mine back; `children` are the other
 *   buttons
 * @returns {JSX.Element} The two results.
 */
export function BothResults({ mine, theirs, senderName, share, children }) {
  const heat = useChickenHeat();
  const { line, isHappy } = verdictFor(mine.score, theirs.score);
  return (
    <div className="both-results">
      {heat !== CHICKEN_OFF && <ChickBubble mood={isHappy ? 'smug' : 'angry'} text={line} lang="vi" />}
      <Card className="versus">
        <Side title="You" result={mine} />
        <Side title={senderName || 'Your friend'} result={theirs} />
      </Card>
      <div className="exam-actions">
        {children}
        <ShareButton
          share={share}
          bubble={{ text: line, situation: isHappy ? 'examPerfect' : 'examWithMistakes' }}
          label="Send my result back"
        />
      </div>
    </div>
  );
}

/**
 * One of the two results: a question as a word, a set with a mark per question, an exam with a bar per section.
 * @param {{title: string, result: object}} props - see BothResults
 * @returns {JSX.Element} The column.
 */
function Side({ title, result: { score, picked, results, sections } }) {
  const isRight = score.correct === score.count;
  if (!results && !sections) {
    return (
      <div>
        <h3>{title}</h3>
        <strong className="versus-word" data-right={isRight}>
          {isRight ? 'Correct ✓' : 'Incorrect ×'}
        </strong>
        {picked && <small>First answer: {picked}</small>}
      </div>
    );
  }
  return (
    <div>
      <h3>{title}</h3>
      <strong>
        {score.correct}/{score.count}
      </strong>
      {results && (
        <>
          <div className="versus-marks" aria-hidden="true">
            {results.map((isQuestionRight, index) => (
              <i key={index} data-right={isQuestionRight}>
                {isQuestionRight ? '✓' : '×'}
              </i>
            ))}
          </div>
          <small>right first time</small>
        </>
      )}
      {sections?.length > 1 &&
        sections.map((section) => (
          <div key={section.label} className="versus-section">
            <span>{section.label}</span>
            <b>
              {section.correct}/{section.count}
            </b>
            <Progress percent={(section.correct / section.count) * PERCENT_MAX} size="sm" />
          </div>
        ))}
    </div>
  );
}
