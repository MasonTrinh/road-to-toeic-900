'use client';

import { useRef, useState } from 'react';
import { useSlideIn } from '@/shared/ui/hooks/useSlideIn';
import { useTranslation } from '@/features/language/LanguageProvider';
import { SegmentedControl } from '@/shared/ui/molecules/SegmentedControl';
import { SplitPane } from '@/shared/ui/templates/SplitPane';
import { Figure, Passage } from '@/features/questions/Passage';
import { groupFigures } from './groups';

const TRIO = 3;
/** How far in px and how long in ms the next question group slides in. */
const QUESTION_SLIDE = { distance: 24, duration: 300 };
const LISTENING_GROUP_PARTS = [3, 4];

/**
 * The passage or graphic card. On narrow screens it stays inline; a photo or graphic keeps its own enlarge button.
 * @param {{questions: object[]}} props - The question group.
 * @returns {JSX.Element|null} The card, or nothing when the group has no material.
 */
function Material({ questions }) {
  const t = useTranslation();
  const { passage } = questions[0];
  const figures = groupFigures(questions);
  if (!passage && !figures.length) return null;

  const title = passage ? t('Reading passage') : t('Graphic');
  return (
    <div className="question-material card" role="region" aria-label={title} tabIndex={0}>
      {passage && <Passage passage={passage} />}
      {figures.map((figure) => (
        <Figure key={figure.src} {...figure} alt={title} />
      ))}
    </div>
  );
}

/**
 * Lays one question group out by its content: material (passage, photo, graphic) gets a left column;
 * without material the questions sit in one centered column, and a 3-question Part 3/4 group
 * goes side by side on wide screens. The controls (player, part label) sit above the questions then.
 * On narrow screens a passage group switches between "Passage" and "Questions" tabs; both stay mounted.
 * @param {{questions: object[], part?: number, controls?: any, children?: any}} props - The group and its cards.
 * @returns {JSX.Element} The split pane.
 */
export function QuestionStage({ questions, part, controls, children }) {
  const t = useTranslation();
  const first = questions[0];
  const stage = useRef(null);
  useSlideIn({
    targets: () => [...stage.current.children],
    key: first.id,
    order: first.no,
    ...QUESTION_SLIDE,
  });
  const hasMaterial = Boolean(first.passage) || questions.some((question) => question.image || question.graphic);
  const [picked, setPicked] = useState({ id: first.id, tab: 'passage' });
  const tab = picked.id === first.id ? picked.tab : 'passage';
  const three = !hasMaterial && questions.length === TRIO && LISTENING_GROUP_PARTS.includes(first.part ?? part);
  const aside = hasMaterial ? (
    <>
      {controls}
      {first.passage && (
        <SegmentedControl
          className="material-tabs"
          aria-label={t('Reading passage')}
          value={tab}
          onChange={(value) => setPicked({ id: first.id, tab: value })}
          items={[
            { value: 'passage', label: t('Passage') },
            { value: 'questions', label: t('Questions · {0}', [questions.length]) },
          ]}
        />
      )}
      <Material key={first.id} questions={questions} />
    </>
  ) : null;
  return (
    <SplitPane
      rootRef={stage}
      aside={aside}
      ratio="half"
      contentKey={first.id}
      className={[three ? 'question-stage question-stage-three' : 'question-stage', first.passage && `tab-${tab}`]
        .filter(Boolean)
        .join(' ')}
      asideClassName="question-context"
      mainClassName="question-list"
    >
      {!hasMaterial && controls}
      <div className="question-cards">{children}</div>
    </SplitPane>
  );
}
