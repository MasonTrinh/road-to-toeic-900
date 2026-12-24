'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { useResource } from '@/adapters/hooks/useResource';
import { fetchExamDoc } from '@/adapters/resources/content';
import { useAuth } from '@/features/auth/AuthProvider';
import { ExamResult } from '@/features/exam/components/ExamResult';
import { ExamRunning } from '@/features/exam/components/ExamRunning';
import { buildPaper, finishedAttempt } from '@/features/exam/rules/buildExam';
import { sectionScores } from '@/features/exam/rules/sectionScores';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { scoreOfSections } from '../rules/friendText';
import { examShare } from '../rules/practiceShare';
import { BothResults } from './BothResults';
import { FriendDare } from './FriendDare';

const PANEL_SIZE = { height: 260, radius: 14 };
const SECONDS_PER_MINUTE = 60;

/**
 * The test behind a share link: taken like in the exam room, then both results.
 * @param {{share: object}} props - from shareFromQuery, of kind 'exam'
 * @returns {JSX.Element} The start card, the test, the results, or a loading or error state.
 */
export function SharedExam({ share }) {
  const { ready, saveAttempt } = useProgress();
  const { name: learner } = useAuth();
  const { data: form, error, reload } = useResource(() => fetchExamDoc(share.form), [share.form]);
  const paper = useMemo(() => form && buildPaper(form, share.part), [form, share.part]);
  const [stage, setStage] = useState('start'); // 'start' | 'running' | 'results' | 'review'
  const [attempt, setAttempt] = useState(null);

  // Saves the test like the exam room does. It must stay the same function while the test runs: a new one restarts
  // the clock (useExamRun).
  const finish = useCallback(
    (picked) => {
      const finished = finishedAttempt(paper, learner, picked);
      saveAttempt(finished);
      setAttempt(finished);
      setStage('results');
    },
    [paper, learner, saveAttempt],
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [stage]);

  if (error) {
    const details = errorDetails(error, `shared test ${share.form}`);
    return <ErrorScreen compact kind={errorKind(error)} onRetry={reload} details={details} />;
  }
  if (!form || !ready) {
    return (
      <LoadingBlock label="Getting the test">
        <Skeleton {...PANEL_SIZE} />
      </LoadingBlock>
    );
  }
  const theirSections = paper && sectionsOf(paper, share.scores);
  if (!theirSections) return <ErrorScreen compact kind="404" />;

  if (stage === 'running') return <ExamRunning paper={paper} onDone={finish} />;
  if (stage === 'review') {
    const questions = paper.sections.flatMap((section) => section.questions);
    return (
      <>
        <PageHeader
          crumbs={[{ label: 'Both results', onClick: () => setStage('results') }, { label: 'Review' }]}
          title="Results"
        />
        <ExamResult
          attempt={attempt}
          questions={questions}
          onAgain={() => setStage('running')}
          onBack={() => setStage('results')}
        />
      </>
    );
  }
  if (stage === 'results') {
    const mySections = sectionScores(attempt);
    return (
      <BothResults
        mine={{ score: scoreOfSections(mySections), sections: mySections }}
        theirs={{ score: scoreOfSections(theirSections), sections: theirSections }}
        senderName={share.name}
        share={examShare(attempt, mySections)}
      >
        <Button variant="primary" onClick={() => setStage('review')}>
          Review my mistakes
        </Button>
      </BothResults>
    );
  }
  return (
    <>
      <FriendDare share={share} theirScore={scoreOfSections(theirSections)} what="a test" />
      <Card className="shared-test">
        <h1>{paper.label}</h1>
        <p className="caption">
          {paper.total} questions · {Math.round(paper.seconds / SECONDS_PER_MINUTE)} minutes
        </p>
        <Button variant="primary" onClick={() => setStage('running')}>
          Take the same test
        </Button>
      </Card>
    </>
  );
}

/**
 * The sender's score per section, checked against the test.
 * @param {{sections: object[]}} paper - from buildPaper
 * @param {number[]} scores - from the link
 * @returns {?{label: string, correct: number, count: number}[]} null when they do not belong to this test
 */
function sectionsOf(paper, scores) {
  const sections = paper.sections.map(({ label, questions }, index) => ({
    label,
    correct: scores[index],
    count: questions.length,
  }));
  const isPossible = scores.length === sections.length && sections.every(({ correct, count }) => correct <= count);
  return isPossible ? sections : null;
}
