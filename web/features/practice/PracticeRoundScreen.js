'use client';

import { useState } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { fetchPracticeSets } from '@/adapters/resources/content';
import { partSpec } from '@road-to-toeic/shared/exam/parts.js';
import { useProgress } from '@/features/progress/ProgressProvider';
import { QuestionSkeleton } from '@/features/questions/QuestionSkeleton';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { PracticeRound } from './components/PracticeRound';
import { useRoundSize } from './state/roundSize';

/**
 * One Part: draws a round of random questions, then another each time the learner asks.
 * @param {{part: number}} props - The Part in the address; anything but 1 to 7 is a 404.
 * @returns {JSX.Element} The round, or its loading or error state.
 */
export function PracticeRoundScreen({ part }) {
  const { ready } = useProgress();
  const size = useRoundSize();
  const isPart = Boolean(partSpec(part));
  // `draw` changes only when new questions are asked for; `repeatedSets` are the wrong ones of the round before.
  const [round, setRound] = useState({ number: 1, draw: 1, repeatedSets: null });
  const drawn = useResource(() => fetchPracticeSets(part, size), [part, size, round.draw], {
    enabled: isPart && ready,
  });

  /**
   * Starts the next round.
   * @param {?object[]} sets - the sets to practise again, or null to draw new ones
   * @returns {void}
   */
  function startRound(sets) {
    setRound({ number: round.number + 1, draw: sets ? round.draw : round.draw + 1, repeatedSets: sets });
  }

  if (!isPart) return <ErrorScreen compact kind="404" />;
  if (drawn.error) {
    const details = errorDetails(drawn.error, `practice part ${part}`);
    return <ErrorScreen compact kind={errorKind(drawn.error)} onRetry={drawn.reload} details={details} />;
  }
  const sets = round.repeatedSets ?? drawn.data;
  if (!sets) {
    return <QuestionSkeleton label="Picking questions" />;
  }
  if (!sets.length) return <p className="caption">No questions available yet.</p>;
  return <PracticeRound key={round.number} part={part} sets={sets} onStartRound={startRound} />;
}
