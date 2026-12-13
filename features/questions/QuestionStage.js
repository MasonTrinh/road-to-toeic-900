'use client';

import { useState } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { Button } from '@/shared/ui/atoms/Button';
import { Modal } from '@/shared/ui/organisms/Modal';
import { Figure, Passage } from '@/features/exercises/Passage';
import { groupFigures } from './groups';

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
      {figures.map(figure => <Figure key={figure.src} {...figure} alt={title} />)}
    </>
  );
  return (
    <>
      <div className="question-material card" role="region" aria-label={title} tabIndex={0}>{content}</div>
      <Button className="open-material" size="sm" onClick={() => setOpen(true)}>{title} ↗</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>{content}</Modal>
    </>
  );
}

export function QuestionStage({ questions, controls, children }) {
  const first = questions[0];
  const layout = first.passage ? 'reading' : questions.some(q => q.image || q.graphic) ? 'figure' : 'plain';
  return (
    <div className="question-stage" data-layout={layout}>
      <aside className="question-context">
        {controls}
        <Material key={first.id} questions={questions} />
      </aside>
      <div className="question-list">{children}</div>
    </div>
  );
}
