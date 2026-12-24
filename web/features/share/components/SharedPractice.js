'use client';

import { useState } from 'react';
import { firstOutcome, withAnswer } from '@/features/practice/rules/round';
import { PracticeSet } from '@/features/questions/PracticeSet';
import { resultOfRound } from '../rules/roomResult';

const CRUMBS = [{ label: 'Practice', href: '/practice' }, { label: 'From a friend' }];

/**
 * The question or the set of a room, answered like any practice.
 * @param {{roomId: string, content: object, set: object, onDone: (result: object) => void}} props - `set` from loadSharedQuestions;
 *   `onDone` gets the result by first answers, as packages/shared/shareRoom.js shapes it
 * @returns {JSX.Element} The questions.
 */
export function SharedPractice({ roomId, content, set, onDone }) {
  const [results, setResults] = useState({});
  const hasAnswered = Object.keys(results).length > 0;

  /**
   * Hands over the result of the round.
   * @returns {void}
   */
  function finish() {
    const outcomes = set.questions.map((question) => firstOutcome(question, results));
    onDone(resultOfRound(content, outcomes, results[set.questions[0].id]?.firstPicked));
  }

  const round = {
    roomId,
    place: content.place,
    crumbs: CRUMBS,
    results,
    finishLabel: 'See the board',
    onAnswer: (question, picked) => setResults((current) => withAnswer(current, question, picked)),
    onFinish: hasAnswered ? finish : null,
  };
  return <PracticeSet set={set} letters={set.choices} round={round} />;
}
