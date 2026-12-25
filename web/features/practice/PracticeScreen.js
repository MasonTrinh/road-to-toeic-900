'use client';

import { PARTS, SECTIONS } from '@road-to-toeic/shared/exam/parts.js';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { setTaskLabel } from '@/features/questions/setKind';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { SegmentedControl } from '@/shared/ui/molecules/SegmentedControl';
import { ROUND_SIZES } from './rules/round';
import { setRoundSize, useRoundSize } from './state/roundSize';

const SIZE_ITEMS = ROUND_SIZES.map((size) => ({ value: String(size), label: size }));

/**
 * Practice by Part: pick a Part, get a round of random questions.
 * @returns {JSX.Element} The page.
 */
export function PracticeScreen() {
  const size = useRoundSize();
  return (
    <>
      <PageHeader
        eyebrow="Practice"
        title="Practice by Part"
        chick={{ pose: 'smirk', line: 'practice' }}
        subtitle="Pick a Part and get random questions. No clock, and you see at once if an answer is right."
      />
      <div className="practice-size">
        <span className="caption">Questions per round</span>
        <SegmentedControl
          aria-label="Questions per round"
          items={SIZE_ITEMS}
          value={String(size)}
          onChange={(value) => setRoundSize(Number(value))}
        />
      </div>
      <div className="practice-parts">
        {SECTIONS.map((section) => (
          <Card key={section.kind}>
            <h2 className={`exam-group-art learning-tone-${section.kind === 'listening' ? 'lilac' : 'peach'}`}>
              <ChickScene pose={section.kind === 'listening' ? 'listening' : 'letter'} />
              <span className="exam-group-title">{section.label}</span>
            </h2>
            {PARTS.filter((part) => part.section === section.kind).map((part) => (
              <PartRow key={part.part} part={part} />
            ))}
          </Card>
        ))}
      </div>
    </>
  );
}

/**
 * One Part with its button.
 * @param {{part: {part: number, label: string}}} props - The Part.
 * @returns {JSX.Element} The row.
 */
function PartRow({ part }) {
  return (
    <div className="paper-section">
      <div className="paper-section-main">
        <div className="exam-row-head">
          <b>{`Part ${part.part} · ${part.label}`}</b>
        </div>
        <p className="caption">{setTaskLabel(part, { listening: false })}</p>
      </div>
      <Button size="sm" href={`/practice/${part.part}`} aria-label={`Practise Part ${part.part}`}>
        Practise
      </Button>
    </div>
  );
}
