'use client';

// Flashcards over the learner's own saved words (the Day flashcards, without a Day).

import { useMemo } from 'react';
import { useTranslation } from '@/features/language/LanguageProvider';
import { LessonSkeleton } from '@/features/lesson/components/LessonSkeleton';
import { useProgress } from '@/features/progress/ProgressProvider';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { CardsScreen } from './CardsScreen';
import { ownWords } from './rules/savedWords';

/** Flashcards of the learner's saved words. */
export function SavedCardsScreen() {
  const t = useTranslation();
  const { progress, ready, synced, cloud } = useProgress();
  const words = useMemo(() => ownWords(progress), [progress.word]);
  const day = useMemo(() => ({ title: t('My words'), vocabulary: words }), [t, words]);

  // Same wait as useVocabularyBook: a new machine has no saved words until the cloud copy arrives.
  if (!ready || (cloud && !synced)) return <LessonSkeleton blocks={1} />;

  if (!words.length) {
    return (
      <>
        <PageHeader
          crumbs={[{ label: t('Vocabulary'), href: '/vocabulary' }, { label: t('Flashcards') }]}
          title={t('Flashcards')}
        />
        <div className="empty-state">
          <h3>{t('No saved words yet')}</h3>
          <p>
            {t('Select an English word in any lesson, then press “Save word” to see its meaning and keep it here.')}
          </p>
        </div>
      </>
    );
  }

  return <CardsScreen day={day} />;
}
