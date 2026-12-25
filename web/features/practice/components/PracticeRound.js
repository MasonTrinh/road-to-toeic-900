'use client';

import { useEffect, useMemo, useState } from 'react';
import { partSpec } from '@road-to-toeic/shared/exam/parts.js';
import { PracticeSet } from '@/features/questions/PracticeSet';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { roundQuestions, setsToRepeat, withAnswer } from '../rules/round';
import { RoundResult } from './RoundResult';

const PRACTICE_CRUMB = { label: 'Practice', href: '/practice' };

/**
 * One round: its questions, then its result. Results live here only; each answer is also saved as in a lesson.
 * @param {{part: number, sets: object[], onStartRound: (sets: ?object[]) => void}} props - `onStartRound` gets the
 *   sets to practise again, or null for new questions.
 * @returns {JSX.Element} The questions or the result.
 */
export function PracticeRound({ part, sets, onStartRound }) {
  const [results, setResults] = useState({});
  const [isFinished, setIsFinished] = useState(false);
  const title = `Part ${part} · ${partSpec(part).label}`;
  const set = useMemo(() => ({ id: `practice-${part}`, part, title, questions: roundQuestions(sets) }), [sets]);

  // The address stays the same, so the browser would keep the old scroll position on a new round and on its result.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [isFinished]);

  if (isFinished) {
    const resultTitle = `Part ${part} result`;
    return (
      <>
        <PageHeader crumbs={[PRACTICE_CRUMB, { label: resultTitle }]} title={resultTitle} />
        <RoundResult
          part={part}
          title={title}
          questions={set.questions}
          results={results}
          onRepeatWrong={() => onStartRound(setsToRepeat(sets, results))}
          onNewQuestions={() => onStartRound(null)}
        />
      </>
    );
  }

  const round = {
    crumbs: [PRACTICE_CRUMB, { label: `Part ${part}` }],
    results,
    onAnswer: (question, picked) => setResults((current) => withAnswer(current, question, picked)),
    onFinish: () => setIsFinished(true),
  };
  return <PracticeSet set={set} round={round} />;
}
