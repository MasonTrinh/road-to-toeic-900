'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
// Exam room. Three stages on one screen: pick a paper → take it → results.
//
// One screen rather than three routes: if the URL changed midway, Back would lose
// the attempt in progress, and the clock cannot be rewound.
//
// It belongs to NO lesson. Each paper is a full 200-question TOEIC test taken
// whole from one source test (content/exam/), so it lives at /exam and not under
// /day/[slug].

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { errorKind } from '@/api/errors';
import { Button } from '@/shared/ui/atoms/Button';
import { Callout } from '@/shared/ui/atoms/Callout';
import { InlineError } from '@/shared/ui/molecules/InlineError';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { Modal } from '@/shared/ui/organisms/Modal';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { ExamPicker } from './ExamPicker';
import { QuestionCards } from '@/features/questions/QuestionCards';
import { QuestionStage } from '@/features/questions/QuestionStage';
import { partTitle } from './rules';
import { Tape } from './ExamQuestion';
import { ExamResult } from './ExamResult';
import { QuestionPalette } from './QuestionPalette';
import { buildPaper, newAttempt, paperSummary } from './buildExam';
import { useExamContent } from './useExamContent';
import { clock, useExamRun } from './useExamRun';

// Each submitted attempt is saved in progress.exams under attempt.id. EXAM_SLUG
// below is unused.
const EXAM_SLUG = 'exam-room';

export function ExamScreen() {
  const t = useTranslation();
  const { progress, ready, saveAttempt } = useProgress();
  const { name: learner } = useAuth();
  const { forms, error: formsError, reload: reloadForms } = useExamContent();

  const [paper, setPaper] = useState(null); // paper being taken
  const [attempt, setAttempt] = useState(null); // attempt just submitted
  const [reviewQuestions, setReviewQuestions] = useState([]);

  // Each paper is one fixed, complete file, so "Test 1" is the same for every
  // learner and new papers do not change it, which keeps scores comparable.
  const papers = useMemo(() => forms.map(paperSummary), [forms]);

  const history = useMemo(() => Object.values(progress.exams || {}), [progress.exams]);

  /** `only` = null for the whole paper, or a Part number to take that Part alone. */
  const start = (paperId, only) => {
    const form = forms.find((f) => f.form === paperId);
    const built = form ? buildPaper(form, only) : null;
    if (built) {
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
  if (paper) return <Running key={paper.startedAt} paper={paper} onDone={finish} />;

  if (attempt) {
    return (
      <>
        <PageHeader eyebrow={t('Exam room')} title={t('Results')} />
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
        eyebrow={t('Exam room')}
        title={t('Practice test')}
        subtitle={
          learner
            ? t('{0} — your results are saved to your account across devices.', [learner])
            : t('A full TOEIC test with 200 questions across 7 parts. Listening follows the audio; Reading is self-paced within the time limit.')
        }
      />
      {formsError && <InlineError what="Could not load the tests." kind={errorKind(formsError)} onRetry={reloadForms} />}
      <ExamPicker papers={papers} history={history} onStart={start} />
      <Callout style={{ marginTop: 'var(--space-5)' }}>
        {t('Results show correct-answer counts because ETS does not publish a conversion table for the 10–990 score scale.')}
      </Callout>
    </>
  );
}

/**
 * The test-taking stage. Separate so the clock hook only lives during the exam.
 *
 * The time bar, question palette and nav buttons sit outside the question scroll
 * area.
 */
function Running({ paper, onDone }) {
  const t = useTranslation();
  const run = useExamRun(paper, onDone);
  const [confirming, setConfirming] = useState(false);
  const panel = useRef(null);
  useEffect(() => {
    const main = panel.current;
    main.scrollTop = 0;
    const card = document.getElementById('clip-' + run.question.id);
    if (card && run.index !== run.clipStart && card.getBoundingClientRect().bottom > main.getBoundingClientRect().bottom) {
      main.scrollTop = card.getBoundingClientRect().top - main.getBoundingClientRect().top;
    }
  }, [run.index, run.clipStart, run.question.id]);

  // Warn when the tab is closed mid-exam: a lost attempt cannot be recovered.
  useEffect(() => {
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const blank = run.marks.filter((m) => !m.picked).length;
  const endLabel = run.isLastSection ? t('Submit test') : t('Finish {0}', [t(run.section.label)]);

  return (
    <div className="exam-run">
      <div className="exam-bar">
        {/* For a single Part the paper label already contains the Part name;
            appending it again would repeat it. */}
        <span className="exam-bar-label">
          {t(paper.only ? paper.label : `${paper.label} · ${run.section.label}`)}
        </span>
        <b className={`exam-clock ${run.left <= 30 ? 'is-low' : ''}`}>{clock(run.left)}</b>
        <span className="caption">
          {t('Question')} {run.noInSection}/{run.sectionTotal} {t('· answered')} {run.answered}/{run.total}
        </span>
      </div>

      <aside className="exam-side">
        <QuestionPalette marks={run.marks} onGo={run.goInSection} />

        {/* Previous / Next ONLY move between questions and never end a section.
            Finishing is a separate button because it cannot be undone: after
            moving to the next section there is no way back, and losing a whole
            section to a stray "Next" on the last question costs too much. */}
        <div className="exam-controls">
        <div className="exam-actions">
          <Button onClick={run.prev} disabled={run.atSectionStart}>
            {t('Previous')}
          </Button>
          <Button variant="primary" onClick={run.next} disabled={run.atSectionEnd}>
            {t('Next')}
          </Button>
        </div>
        <Button variant="quiet" onClick={() => setConfirming(true)}>
          {t(endLabel)}
        </Button>
        </div>
      </aside>

      <div className="exam-main" ref={panel}>
        <QuestionStage questions={run.clipQuestions} controls={
          run.tape
            ? <Tape key={run.tape.key} src={run.tape.src} onEnded={run.tapeEnded} />
            : <div className="question-label">{t(partTitle(run.question.part))}</div>
        }>
          <QuestionCards questions={run.clipQuestions}
            resultOf={(_, i) => ({ picked: run.picked[run.clipStart + i] })}
            onPick={(_, i, letter) => run.choose(letter, run.clipStart + i)} />
        </QuestionStage>
      </div>

      <Modal open={confirming} onClose={() => setConfirming(false)} title={`${t(endLabel)}?`}>
        <p>
          {run.isLastSection
            ? t('Your test will be graded immediately. You cannot change your answers after submitting.')
            : t('Once you start {0}, you cannot return to {1}.', [t(nextLabel(paper, run.sectionIndex)), t(run.section.label)])}
        </p>
        {blank > 0 && (
          <p className="caption">
            {t('There are')} <b>{blank} {t('unanswered questions')}</b> {t('in this section. Unanswered questions count as incorrect.')}
          </p>
        )}
        <div className="exam-actions" style={{ marginTop: 'var(--space-4)' }}>
          <Button onClick={() => setConfirming(false)}>{t('Continue test')}</Button>
          <Button
            variant="primary"
            onClick={() => {
              setConfirming(false);
              run.nextSection();
            }}
          >
            {t(endLabel)}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

const nextLabel = (paper, i) => paper.sections[i + 1]?.label ?? 'the next section';
