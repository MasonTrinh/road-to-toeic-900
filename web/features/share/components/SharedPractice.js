'use client';

import { useEffect, useState } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { firstOutcome, withAnswer } from '@/features/practice/rules/round';
import { PracticeSet } from '@/features/questions/PracticeSet';
import { Button } from '@/shared/ui/atoms/Button';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { scoreOfPractice } from '../rules/friendText';
import { questionShare, setShare } from '../rules/practiceShare';
import { loadSharedQuestions } from '../state/loadSharedQuestions';
import { BothResults } from './BothResults';
import { FriendDare } from './FriendDare';

const PANEL_SIZE = { height: 360, radius: 14 };
const CRUMBS = [{ label: 'Practice', href: '/practice' }, { label: 'From a friend' }];

/**
 * The question or the set behind a share link: answered like any practice, then both results.
 * @param {{share: object, linkKey: string}} props - from shareFromQuery; `linkKey` is the text of the link
 * @returns {JSX.Element} The questions, the results, or a loading or error state.
 */
export function SharedPractice({ share, linkKey }) {
  const { data: set, error, reload } = useResource(() => loadSharedQuestions(share), [linkKey]);
  const [results, setResults] = useState({});
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [isFinished]);

  if (error) {
    const details = errorDetails(error, 'shared questions');
    return <ErrorScreen compact kind={errorKind(error)} onRetry={reload} details={details} />;
  }
  if (set === undefined) {
    return (
      <LoadingBlock label="Getting the questions">
        <Skeleton {...PANEL_SIZE} />
      </LoadingBlock>
    );
  }
  if (!set) return <ErrorScreen compact kind="404" />;

  if (isFinished) {
    return (
      <BothResults
        mine={myResult(share, set, results)}
        theirs={{ score: scoreOfPractice(share), picked: share.picked, results: share.results }}
        senderName={share.name}
        share={shareBack(share, set, results)}
      >
        <Button variant="primary" href={set.part ? `/practice/${set.part}` : '/practice'}>
          Try more questions
        </Button>
      </BothResults>
    );
  }

  const { length } = set.questions;
  const hasAnswered = Object.keys(results).length > 0;
  const what = length === 1 ? 'one question' : `${length} questions`;
  const round = {
    place: share.place,
    crumbs: CRUMBS,
    results,
    intro: hasAnswered ? null : <FriendDare share={share} theirScore={scoreOfPractice(share)} what={what} />,
    finishLabel: 'See both results',
    onAnswer: (question, picked) => setResults((current) => withAnswer(current, question, picked)),
    onFinish: hasAnswered ? () => setIsFinished(true) : null,
  };
  return <PracticeSet set={set} letters={set.choices} round={round} />;
}

/**
 * The friend's own result, by first answers.
 * @param {object} share - the opened link
 * @param {{questions: object[]}} set - its questions
 * @param {object} results - by question id
 * @returns {object} for BothResults
 */
function myResult(share, set, results) {
  const outcomes = set.questions.map((question) => firstOutcome(question, results) === 'right');
  const score = { correct: outcomes.filter(Boolean).length, count: outcomes.length };
  if (share.kind === 'set') return { score, results: outcomes };
  return { score, picked: results[set.questions[0].id].firstPicked };
}

/**
 * The same questions with the friend's own result.
 * @param {object} share - the opened link
 * @param {{questions: object[], part: ?number}} set - its questions
 * @param {object} results - by question id
 * @returns {object} for ShareButton
 */
function shareBack({ kind, place }, { questions, part }, results) {
  if (kind === 'set') return setShare({ questions, resultOf: (question) => results[question.id], place, part });
  const [question] = questions;
  const { firstPicked } = results[question.id];
  return questionShare({
    question,
    result: { picked: firstPicked, correct: firstPicked === question.answer },
    place,
    part,
  });
}
