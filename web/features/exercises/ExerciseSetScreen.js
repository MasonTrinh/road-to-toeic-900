'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { useState } from 'react';
import { PracticeSet } from '@/features/questions/PracticeSet';
import { Button } from '@/shared/ui/atoms/Button';
import { Card } from '@/shared/ui/atoms/Card';
import { Notice } from '@/shared/ui/atoms/Notice';
import { Textarea } from '@/shared/ui/atoms/Textarea';
import { isRewriteSet } from './exerciseRules';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';

export function ExerciseSetScreen({ slug, setId, day }) {
  const t = useTranslation();
  const set = day.exercises.find((s) => setPathFromId(s.id) === setId);

  if (!set) {
    return <Notice>{t('Exercise set not found: “')}{setId}&rdquo;.</Notice>;
  }

  const nextSet = day.exercises[day.exercises.indexOf(set) + 1];
  return (
    <PracticeSet key={set.id} day={day} set={set} base={`/day/${slug}/exercises`} nextSet={nextSet}
      renderResponse={isRewriteSet(set) ? item => <RewriteCard key={item.id} item={item} /> : null} />
  );
}

/** Sentence rewriting. Draft in the box, then reveal the sample answer to compare. */
function RewriteCard({ item }) {
  const t = useTranslation();
  const [draft, setDraft] = useState('');
  const [shown, setShown] = useState(false);

  return (
    <Card>
      <div className="stack" style={{ gap: 'var(--space-4)' }}>
        <p style={{ fontSize: 'var(--text-lg)', lineHeight: 'var(--leading-snug)' }}>
          <strong>{item.no}.</strong> {item.text}
        </p>

        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('Rewrite the sentence here…')}
          aria-label={t('Rewrite the sentence here…')}
          rows={2}
        />

        {shown ? (
          <div className="feedback feedback-success">
            {t('Sample answer:')} <strong>{item.answer}</strong>
          </div>
        ) : (
          <div className="row row-end">
            <Button onClick={() => setShown(true)}>{t('Show sample answer')}</Button>
          </div>
        )}
      </div>
    </Card>
  );
}
