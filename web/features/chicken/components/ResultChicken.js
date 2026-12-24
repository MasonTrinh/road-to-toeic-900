'use client';

// The chicken on a result screen: one line when the screen opens. Used by the games and the exam.
import { useEffect } from 'react';
import { useAngryChicken } from '../state/useAngryChicken';
import { ChickenReaction } from './ChickenReaction';

const PLACE = 'result';

/**
 * Says one line for a finished game or exam.
 * @param {{situation: 'setDone'|'examPerfect'|'examWithMistakes', renderAction?: Function}} props - What was finished;
 *   `renderAction(bubble)` gives a button under the words.
 * @returns {?JSX.Element} The chicken; null when it is Off.
 */
export function ResultChicken({ situation, renderAction }) {
  const chicken = useAngryChicken();

  useEffect(() => {
    chicken.react(situation, PLACE);
  }, [situation]);

  const bubble = chicken.bubbleFor(PLACE);
  return (
    bubble && (
      <div className="result-chick">
        <ChickenReaction {...bubble} action={renderAction?.(bubble)} />
      </div>
    )
  );
}
