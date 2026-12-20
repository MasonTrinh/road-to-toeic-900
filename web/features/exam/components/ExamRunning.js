'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { QuestionCards } from '@/features/questions/QuestionCards';
import { QuestionStage } from '@/features/questions/QuestionStage';
import { Button } from '@/shared/ui/atoms/Button';
import { QuestionNav } from '@/shared/ui/molecules/QuestionNav';
import { Modal } from '@/shared/ui/organisms/Modal';
import { clock } from '../rules/clock';
import { partTitle } from '../rules/parts';
import { useExamRun } from '../state/useExamRun';
import { Tape } from './ExamQuestion';
import { useWorkScreen } from '@/features/navigation/workScreen';

/**
 * The test-taking stage of the exam room. Separate from ExamScreen so the clock hook only lives during the exam.
 *
 * The time bar, question palette and nav buttons sit outside the question scroll
 * area.
 */
export function ExamRunning({ paper, onDone }) {
  useWorkScreen();
  const t = useTranslation();
  const run = useExamRun(paper, onDone);
  const [confirming, setConfirming] = useState(false);
  const panel = useRef(null);
  useEffect(() => {
    const main = panel.current;
    main.scrollTop = 0;
    const card = document.getElementById('clip-' + run.question.id);
    if (
      card &&
      run.index !== run.clipStart &&
      card.getBoundingClientRect().bottom > main.getBoundingClientRect().bottom
    ) {
      main.scrollTop = card.getBoundingClientRect().top - main.getBoundingClientRect().top;
    }
  }, [run.index, run.clipStart, run.question.id]);

  // Warn when the tab is closed mid-exam: a lost attempt cannot be recovered.
  useEffect(() => {
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const navItems = run.marks.map((mark) => ({
    key: String(mark.no),
    label: mark.no,
    status: mark.current ? 'current' : mark.picked ? 'answered' : 'todo',
  }));
  const navGroups = partGroups(run.section.questions, t);
  // Printed numbers of the clip on screen, e.g. "32–34" or "101".
  const shown = run.clipQuestions;
  const clipRange = shown.length > 1 ? `${shown[0].no}–${shown.at(-1).no}` : `${shown[0].no}`;
  const blank = run.marks.filter((m) => !m.picked).length;
  const endLabel = run.isLastSection ? t('Submit test') : t('Finish {0}', [t(run.section.label)]);

  return (
    <div className="exam-run">
      <div className="exam-bar">
        {/* For a single Part the paper label already contains the Part name;
            appending it again would repeat it. */}
        <span className="exam-bar-label" title={t(paper.only ? paper.label : `${paper.label} · ${run.section.label}`)}>
          {t(paper.only ? paper.label : `${paper.label} · ${run.section.label}`)}
        </span>
        <b className={`exam-clock ${run.left <= 30 ? 'is-low' : ''}`}>{clock(run.left)}</b>
        <span className="caption">
          {t('Question')} {run.noInSection}/{run.sectionTotal} {t('· answered')} {run.answered}/{run.total}
        </span>
      </div>

      <aside className="exam-side">
        <QuestionNav
          items={navItems}
          current={Math.max(
            0,
            run.marks.findIndex((mark) => mark.current),
          )}
          onSelect={run.goInSection}
          groups={navGroups}
          strip
          prefix={`Q${clipRange}`}
          steps={{
            current: run.groupIndex,
            count: run.groupStarts.length,
            onChange: (i) => run.goInSection(run.groupStarts[i]),
          }}
        />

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
        {/* The tape sits here, outside QuestionStage: the stage redraws its columns for every
            question group, and a remounted tape would replay its clip from the start. */}
        {run.tape && <Tape key={run.tape.key} src={run.tape.src} onEnded={run.tapeEnded} />}
        <QuestionStage
          questions={run.clipQuestions}
          part={run.question.part}
          controls={run.tape ? null : <div className="question-label">{t(partTitle(run.question.part))}</div>}
        >
          <QuestionCards
            questions={run.clipQuestions}
            resultOf={(_, i) => ({ picked: run.picked[run.clipStart + i] })}
            onPick={(_, i, letter) => run.choose(letter, run.clipStart + i)}
          />
        </QuestionStage>
      </div>

      <Modal open={confirming} onClose={() => setConfirming(false)} title={`${t(endLabel)}?`}>
        <p>
          {run.isLastSection
            ? t('Your test will be graded immediately. You cannot change your answers after submitting.')
            : t('Once you start {0}, you cannot return to {1}.', [
                t(nextLabel(paper, run.sectionIndex)),
                t(run.section.label),
              ])}
        </p>
        {blank > 0 && (
          <p className="caption">
            {t('There are')}{' '}
            <b>
              {blank} {t('unanswered questions')}
            </b>{' '}
            {t('in this section. Unanswered questions count as incorrect.')}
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

/**
 * The TOEIC parts inside a section as map groups: "Part 2 · 7–31", 0-based inclusive indexes.
 * @param {{part: number, no: number}[]} questions - The section's questions in order.
 * @param {(key: string, args?: any[]) => string} t - Translate function.
 * @returns {{title: string, from: number, to: number}[]} One group per run of the same part.
 */
function partGroups(questions, t) {
  const out = [];
  questions.forEach((question, i) => {
    const last = out.at(-1);
    if (last && last.part === question.part) {
      last.to = i;
      last.lastNo = question.no;
    } else out.push({ part: question.part, from: i, to: i, firstNo: question.no, lastNo: question.no });
  });
  return out.map(({ part, from, to, firstNo, lastNo }) => ({
    title: `${t('Part {0}', [part])} · ${firstNo}–${lastNo}`,
    from,
    to,
  }));
}
