'use client';

import { useCallback, useMemo, useRef } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { fetchExamDoc } from '@/adapters/resources/content';
import { useAuth } from '@/features/auth/AuthProvider';
import { ExamRunning } from '@/features/exam/components/ExamRunning';
import { buildPaper, finishedAttempt } from '@/features/exam/rules/buildExam';
import { sectionScores } from '@/features/exam/rules/sectionScores';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { isSamePaper } from '../rules/roomResult';

const PANEL_SIZE = { height: 260, radius: 14 };

/**
 * The test of a room, taken like in the exam room. The clock starts as soon as the paper is there.
 * @param {{content: object, onDone: (result: {scores: number[]}, review: object) => void}} props - `content` of kind
 *   'exam'; `onDone` gets the score per section and `{ attempt, questions }` to look through
 * @returns {JSX.Element} The test, or a loading or error state.
 */
export function SharedExam({ content, onDone }) {
  const { ready, saveAttempt } = useProgress();
  const { name: learner } = useAuth();
  const { data: form, error, reload } = useResource(() => fetchExamDoc(content.form), [content.form]);
  const paper = useMemo(() => form && buildPaper(form, content.part), [form, content.part]);
  const done = useRef(onDone);
  done.current = onDone;

  // Saves the test like the exam room does. It must stay the same function while the test runs: a new one restarts
  // the clock (useExamRun).
  const finish = useCallback(
    (picked) => {
      const finished = finishedAttempt(paper, learner, picked);
      saveAttempt(finished);
      done.current(
        { scores: sectionScores(finished).map((section) => section.correct) },
        { attempt: finished, questions: paper.sections.flatMap((section) => section.questions) },
      );
    },
    [paper, learner, saveAttempt],
  );

  if (error) {
    const details = errorDetails(error, `shared test ${content.form}`);
    return <ErrorScreen compact kind={errorKind(error)} onRetry={reload} details={details} />;
  }
  if (!form || !ready) {
    return (
      <LoadingBlock label="Getting the test">
        <Skeleton {...PANEL_SIZE} />
      </LoadingBlock>
    );
  }
  // A paper replaced since the room was made cannot be put on its board.
  if (!isSamePaper(paper, content.sections)) return <ErrorScreen compact kind="404" />;
  return <ExamRunning paper={paper} onDone={finish} />;
}
