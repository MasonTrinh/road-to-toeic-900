'use client';

import { useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Modal } from '@/shared/ui/organisms/Modal';
import { SplitPane } from '@/shared/ui/templates/SplitPane';
import { Figure, Passage } from '@/features/questions/Passage';
import { groupFigures } from './groups';

const TRIO = 3;
const LISTENING_GROUP_PARTS = [3, 4];

function Material({ questions }) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const { passage } = questions[0];
  const figures = groupFigures(questions);
  if (!passage && !figures.length) return null;

  const title = passage ? t('Reading passage') : t('Graphic');
  const content = (
    <>
      {passage && <Passage passage={passage} />}
      {figures.map((figure) => (
        <Figure key={figure.src} {...figure} alt={title} />
      ))}
    </>
  );
  return (
    <>
      <div className="question-material card" role="region" aria-label={title} tabIndex={0}>
        {content}
      </div>
      <Button className="open-material" size="sm" onClick={() => setOpen(true)}>
        {title} ↗
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        {content}
      </Modal>
    </>
  );
}

/**
 * Lays one question group out by its content: material (passage, photo, graphic) gets a left column;
 * without material the questions sit in one centered column, and a 3-question Part 3/4 group
 * goes side by side on wide screens. The controls (player, part label) sit above the questions then.
 * @param {{questions: object[], part?: number, controls?: any, children?: any}} props - The group and its cards.
 * @returns {JSX.Element} The split pane.
 */
export function QuestionStage({ questions, part, controls, children }) {
  const first = questions[0];
  const hasMaterial = Boolean(first.passage) || questions.some((question) => question.image || question.graphic);
  const three = !hasMaterial && questions.length === TRIO && LISTENING_GROUP_PARTS.includes(first.part ?? part);
  const aside = hasMaterial ? (
    <>
      {controls}
      <Material key={first.id} questions={questions} />
    </>
  ) : null;
  return (
    <SplitPane
      aside={aside}
      ratio="half"
      contentKey={first.id}
      className={three ? 'question-stage question-stage-three' : 'question-stage'}
      asideClassName="question-context"
      mainClassName="question-list"
    >
      {!hasMaterial && controls}
      <div className="question-cards">{children}</div>
    </SplitPane>
  );
}
