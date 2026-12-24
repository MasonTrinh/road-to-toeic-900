'use client';

// Kit entries: practice controls (Pager, AnswerOption, SegmentedControl, QuestionNav).

import { useState } from 'react';
import { Pager } from '@/shared/ui/atoms/Pager';
import { AnswerOption } from '@/shared/ui/molecules/AnswerOption';
import { QuestionNav } from '@/shared/ui/molecules/QuestionNav';
import { SegmentedControl } from '@/shared/ui/molecules/SegmentedControl';
import { CHILDREN, CLASSNAME, entry, example } from './helpers';

const STATUSES = ['correct', 'wrong', 'answered'];
const INLINE_COUNT = 6;
const PAGER_COUNT = 25;
const FULL_TEST_COUNT = 200;
const DEMO_CURRENT = 4;
const DEMO_CYCLE = STATUSES.length;

/**
 * Builds demo questions: the current one, then a repeating status pattern.
 * @param {number} count - How many questions.
 * @param {number} current - Index of the current one.
 * @returns {{key: string, status: string}[]} Items for QuestionNav.
 */
function demoQuestions(count, current) {
  return Array.from({ length: count }, (_, i) => ({
    key: `q${i}`,
    status: i === current ? 'current' : i < current ? STATUSES[i % DEMO_CYCLE] : 'todo',
  }));
}

const PART_GROUPS = [
  { title: 'Part 1 · 1–6', from: 0, to: 5 }, // clean-code-ok: demo data
  { title: 'Part 2 · 7–31', from: 6, to: 30 }, // clean-code-ok: demo data
  { title: 'Part 3 · 32–70', from: 31, to: 69 }, // clean-code-ok: demo data
  { title: 'Part 4 · 71–100', from: 70, to: 99 }, // clean-code-ok: demo data
  { title: 'Part 5 · 101–130', from: 100, to: 129 }, // clean-code-ok: demo data
  { title: 'Part 6 · 131–146', from: 130, to: 145 }, // clean-code-ok: demo data
  { title: 'Part 7 · 147–200', from: 146, to: 199 }, // clean-code-ok: demo data
];

/**
 * Interactive QuestionNav for the kit page.
 * @param {{count: number, groups?: object[], strip?: boolean}} props - Demo size and options.
 * @returns {JSX.Element} The demo.
 */
function QuestionNavDemo({ count, groups, strip }) {
  const [current, setCurrent] = useState(Math.min(DEMO_CURRENT, count - 1));
  return (
    <QuestionNav
      items={demoQuestions(count, current)}
      current={current}
      onSelect={setCurrent}
      groups={groups}
      strip={strip}
    />
  );
}

/**
 * Interactive Pager for the kit page.
 * @param {{label?: string}} props - Optional label before the count.
 * @returns {JSX.Element} The demo.
 */
function PagerDemo({ label }) {
  const [current, setCurrent] = useState(0);
  return <Pager current={current} count={PAGER_COUNT} onChange={setCurrent} label={label} />;
}

/**
 * Two-view SegmentedControl for the kit page.
 * @returns {JSX.Element} The demo.
 */
function SegmentedDemo() {
  const [value, setValue] = useState('passage');
  return (
    <SegmentedControl
      aria-label="View"
      value={value}
      onChange={setValue}
      items={[
        { value: 'passage', label: 'Passage' },
        { value: 'questions', label: 'Questions · 2' },
      ]}
    />
  );
}

/**
 * Pick-one AnswerOption list for the kit page.
 * @param {{selectedLook?: 'filled'|'outlined'}} props - How the picked one looks.
 * @returns {JSX.Element} The demo.
 */
function AnswerOptionDemo({ selectedLook }) {
  const [picked, setPicked] = useState('B');
  return (
    <div style={{ display: 'grid', gap: 'var(--space-2)', width: '100%' }}>
      {['A', 'B', 'C', 'D'].map((letter) => (
        <AnswerOption
          key={letter}
          letter={letter}
          state={picked === letter ? 'selected' : 'default'}
          selectedLook={selectedLook}
          onClick={() => setPicked(letter)}
        >
          Option text {letter}
        </AnswerOption>
      ))}
    </div>
  );
}

export const PRACTICE_ENTRIES = [
  entry(
    'pager',
    'Pager',
    'Display',
    'atoms',
    'One block with three cells: previous, "label · n / N", next. Used by QuestionNav above inlineLimit.',
    [
      example(
        'With a label',
        () => <PagerDemo label="Q101" />,
        '<Pager current={i} count={15} onChange={setI} label="Q101" />',
      ),
      example('Count only', () => <PagerDemo />, '<Pager current={i} count={15} onChange={setI} />'),
    ],
    [
      ['current', 'number', '', '0-based index.'],
      ['count', 'number', '', 'Total.'],
      ['onChange', '(index) => void', '', 'Called with the new index.'],
      ['label', 'string', "''", 'Before the count, e.g. "Q101" or "Q32–34".'],
      CLASSNAME,
    ],
  ),
  entry(
    'answer-option',
    'AnswerOption',
    'Input',
    'molecules',
    'One answer choice (A–D) for every question screen. Do not write another option class.',
    [
      example(
        'Pick one',
        () => <AnswerOptionDemo />,
        '<AnswerOption letter="A" state="selected" onClick={pick}>Text</AnswerOption>',
      ),
      example(
        'Pick one, outlined',
        () => <AnswerOptionDemo selectedLook="outlined" />,
        '<AnswerOption letter="A" state="selected" selectedLook="outlined" onClick={pick}>Text</AnswerOption>',
      ),
      example(
        'Graded',
        () => (
          <div style={{ display: 'grid', gap: 'var(--space-2)', width: '100%' }}>
            <AnswerOption letter="A" state="correct">
              Correct
            </AnswerOption>
            <AnswerOption letter="B" state="wrong">
              Wrong
            </AnswerOption>
            <AnswerOption letter="C" disabled>
              Disabled
            </AnswerOption>
          </div>
        ),
        '<AnswerOption letter="A" state="correct">Correct</AnswerOption>',
      ),
    ],
    [
      ['letter', 'string', '', 'Badge text, A–D.'],
      [
        'state',
        "'default' | 'selected' | 'correct' | 'wrong'",
        "'default'",
        'Look; aria-pressed is true unless default.',
      ],
      [
        'selectedLook',
        "'filled' | 'outlined'",
        "'filled'",
        'Selected state only: the whole cell in the brand colour, or just its border.',
      ],
      ['disabled', 'boolean', 'false', 'Not clickable.'],
      ['onClick', 'function', '', 'Picked.'],
      CHILDREN,
      CLASSNAME,
    ],
  ),
  entry(
    'segmented-control',
    'SegmentedControl',
    'Input',
    'molecules',
    'Switch between 2–4 views of the same screen (Passage / Questions). Arrow keys move.',
    [
      example(
        'Two views',
        () => <SegmentedDemo />,
        '<SegmentedControl items={items} value={view} onChange={setView} aria-label="View" />',
      ),
    ],
    [
      ['items', '{value, label}[]', '', 'Segments.'],
      ['value', 'string', '', 'Selected value.'],
      ['onChange', '(value) => void', '', 'Selection changed.'],
      ['aria-label', 'string', '', 'Names the tab list.'],
      CLASSNAME,
    ],
  ),
  entry(
    'question-nav',
    'QuestionNav',
    'Display',
    'molecules',
    'Jump between questions. Up to inlineLimit it is a row of chips; above, a pager plus an All button that opens the question map.',
    [
      example(
        '6 questions, inline',
        () => <QuestionNavDemo count={INLINE_COUNT} />,
        '<QuestionNav items={items} current={i} onSelect={setI} />',
      ),
      example(
        '25 questions, pager',
        () => <QuestionNavDemo count={PAGER_COUNT} strip />,
        '<QuestionNav items={items} current={i} onSelect={setI} strip />',
      ),
      example(
        '200 questions, Part 1–7',
        () => <QuestionNavDemo count={FULL_TEST_COUNT} groups={PART_GROUPS} strip />,
        '<QuestionNav items={items} current={i} onSelect={setI} groups={groups} strip />',
      ),
    ],
    [
      ['items', '{key, label?, status}[]', '', 'status: current, correct, wrong, answered, todo.'],
      ['current', 'number', '', 'Index of the current question.'],
      ['onSelect', '(index) => void', '', 'Chip, arrow or map pick.'],
      ['groups', '{title, from, to}[]', '', 'Sections of the map; from/to are 0-based inclusive item indexes.'],
      ['inlineLimit', 'number', '12', 'Most items shown as chips.'],
      ['strip', 'boolean', 'false', 'Thin progress bar below.'],
      ['prefix', 'string', "''", 'Pager label before "n / N", e.g. "Q101".'],
      ['steps', '{current, count, onChange}', '', 'Pager steps when one step is a group of items (exam clips).'],
    ],
  ),
];
