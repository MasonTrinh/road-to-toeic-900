'use client';

// Exam room. Three stages on one screen: pick a paper → take it → results.
//
// One screen rather than three routes: if the URL changed midway, Back would lose
// the attempt in progress, and the clock cannot be rewound.
//
// It belongs to NO lesson. Each paper is a full 200-question TOEIC test taken
// whole from one source test (content/exam/), so it lives at /exam and not under
// /day/[slug].

import { useCallback, useMemo, useState } from 'react';
import { errorKind } from '@/adapters/errors';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Callout } from '@/shared/ui/atoms/Callout';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { ExamPicker } from './components/ExamPicker';
import { ExamPickerSkeleton } from './components/ExamPickerSkeleton';
import { ExamResult } from './components/ExamResult';
import { ExamRunning } from './components/ExamRunning';
import { buildPaper, finishedAttempt } from './rules/buildExam';
import { useExamList, useOpenedPaper } from './state/useExamContent';

// Each submitted attempt is saved in progress.exams under attempt.id.

/** Exam room: pick a test, take it, see the result. */
export function ExamScreen() {
  const { progress, ready, saveAttempt } = useProgress();
  const { name: learner } = useAuth();
  const { papers, loading: isListLoading, error: listError, reload: reloadList } = useExamList();

  const [paper, setPaper] = useState(null); // paper being taken
  const [selected, setSelected] = useState(''); // test opened in the picker
  const [attempt, setAttempt] = useState(null); // attempt just submitted
  const [finishedPaper, setFinishedPaper] = useState(null); // its paper: for the review and for a retake
  const { form, error: formError, reload: reloadForm } = useOpenedPaper(selected);

  const selectedPaper = papers.find((item) => item.id === selected);

  const history = useMemo(() => Object.values(progress.exams || {}), [progress.exams]);

  /**
   * Starts the opened test. The picker's buttons wait for its paper, so the clock and the tape start on this press.
   * @param {?number} only - null for the whole paper, or a Part number to take that Part alone
   * @returns {void}
   */
  const start = (only) => {
    const built = form && buildPaper(form, only);
    if (built) {
      setSelected('');
      setPaper(built);
    }
  };

  /**
   * Takes the paper just finished again (the same test and Part), without asking the API for it.
   * @returns {void}
   */
  const retake = () => {
    setAttempt(null);
    setPaper({ ...finishedPaper, startedAt: new Date().toISOString() });
  };

  const finish = useCallback(
    (picked) => {
      const finished = finishedAttempt(paper, learner, picked);
      saveAttempt(finished);
      setFinishedPaper(paper);
      setAttempt(finished);
      setPaper(null);
    },
    [paper, saveAttempt, learner],
  );

  if (!ready) {
    return (
      <LoadingBlock label="Preparing the exam room">
        <div />
      </LoadingBlock>
    );
  }

  // `key` is the start time: "Retake test" must mount a NEW Running. Without it
  // React reuses the old component and keeps its state (current question,
  // answers, tape position) from the previous attempt.
  if (paper) return <ExamRunning key={paper.startedAt} paper={paper} onDone={finish} />;

  if (attempt) {
    return (
      <>
        <PageHeader
          crumbs={[{ label: 'Exam room', onClick: () => setAttempt(null) }, { label: 'Results' }]}
          title="Results"
        />
        <ExamResult
          attempt={attempt}
          questions={finishedPaper.sections.flatMap((section) => section.questions)}
          onAgain={retake}
          onBack={() => setAttempt(null)}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        crumbs={
          selectedPaper
            ? [{ label: 'Exam room', onClick: () => setSelected('') }, { label: selectedPaper.title }]
            : undefined
        }
        eyebrow="Exam room"
        title="Practice test"
        subtitle={
          learner
            ? undefined
            : 'A full TOEIC test with 200 questions across 7 parts. Listening follows the audio; Reading is self-paced within the time limit.'
        }
      />
      {listError && (
        <InlineError
          className="exam-load-error"
          what="Could not load the tests."
          kind={errorKind(listError)}
          onRetry={reloadList}
        />
      )}
      {formError && (
        <InlineError
          className="exam-load-error"
          what="Could not load this test."
          kind={errorKind(formError)}
          onRetry={reloadForm}
        />
      )}
      {isListLoading && <ExamPickerSkeleton />}
      {!isListLoading && !listError && (
        <ExamPicker
          papers={papers}
          history={history}
          selected={selected}
          paperState={paperStateOf(form, formError)}
          onSelect={setSelected}
          onStart={start}
        />
      )}
      <Callout style={{ marginTop: 'var(--space-5)' }}>
        {
          'Results show correct-answer counts because ETS does not publish a conversion table for the 10–990 score scale.'
        }
      </Callout>
    </>
  );
}

/**
 * Whether the opened test can be started.
 * @param {?object} form - its full paper, null until it is there
 * @param {?Error} error - why the paper could not be read
 * @returns {'ready'|'failed'|'loading'} the state the picker shows
 */
function paperStateOf(form, error) {
  if (form) return 'ready';
  return error ? 'failed' : 'loading';
}
