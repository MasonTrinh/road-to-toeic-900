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
import { useTranslation } from '@/features/language/LanguageProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Callout } from '@/shared/ui/atoms/Callout';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { ExamPicker } from './components/ExamPicker';
import { ExamResult } from './components/ExamResult';
import { ExamRunning } from './components/ExamRunning';
import { buildPaper, newAttempt, paperSummary } from './rules/buildExam';
import { useExamContent } from './state/useExamContent';

// Each submitted attempt is saved in progress.exams under attempt.id.

/** Exam room: pick a test, take it, see the result. */
export function ExamScreen() {
  const t = useTranslation();
  const { progress, ready, saveAttempt } = useProgress();
  const { name: learner } = useAuth();
  const { forms, error: formsError, reload: reloadForms } = useExamContent();

  const [paper, setPaper] = useState(null); // paper being taken
  const [selected, setSelected] = useState(''); // test opened in the picker
  const [attempt, setAttempt] = useState(null); // attempt just submitted
  const [reviewQuestions, setReviewQuestions] = useState([]);

  // Each paper is one fixed, complete file, so "Test 1" is the same for every
  // learner and new papers do not change it, which keeps scores comparable.
  const papers = useMemo(() => forms.map(paperSummary), [forms]);

  const selectedPaper = papers.find((item) => item.id === selected);

  const history = useMemo(() => Object.values(progress.exams || {}), [progress.exams]);

  /** `only` = null for the whole paper, or a Part number to take that Part alone. */
  const start = (paperId, only) => {
    const form = forms.find((f) => f.form === paperId);
    const built = form ? buildPaper(form, only) : null;
    if (built) {
      setSelected('');
      setAttempt(null);
      setPaper(built);
    }
  };

  const finish = useCallback(
    (picked) => {
      const a = newAttempt(paper, learner);
      a.answers = a.answers.map((x, i) => ({ ...x, picked: picked[i] }));
      a.correct = a.answers.filter((x) => x.picked === x.answer).length;
      saveAttempt(a);
      setReviewQuestions(paper.sections.flatMap((s) => s.questions));
      setAttempt(a);
      setPaper(null);
    },
    [paper, saveAttempt, learner],
  );

  if (!ready) {
    return (
      <LoadingBlock label={t('Preparing the exam room')}>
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
          crumbs={[{ label: t('Exam room'), onClick: () => setAttempt(null) }, { label: t('Results') }]}
          title={t('Results')}
        />
        <ExamResult
          attempt={attempt}
          questions={reviewQuestions}
          onAgain={() => start(attempt.paperId, attempt.only ?? null)}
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
            ? [{ label: t('Exam room'), onClick: () => setSelected('') }, { label: t(selectedPaper.title) }]
            : undefined
        }
        eyebrow={t('Exam room')}
        title={t('Practice test')}
        subtitle={
          learner
            ? undefined
            : t(
                'A full TOEIC test with 200 questions across 7 parts. Listening follows the audio; Reading is self-paced within the time limit.',
              )
        }
      />
      {formsError && (
        <InlineError what="Could not load the tests." kind={errorKind(formsError)} onRetry={reloadForms} />
      )}
      <ExamPicker papers={papers} history={history} selected={selected} onSelect={setSelected} onStart={start} />
      <Callout style={{ marginTop: 'var(--space-5)' }}>
        {t(
          'Results show correct-answer counts because ETS does not publish a conversion table for the 10–990 score scale.',
        )}
      </Callout>
    </>
  );
}
