'use client';

// Flashcards over the learner's own saved words (the Day flashcards, without a Day).

import { ChickSays } from '@/shared/ui/molecules/ChickSays';
import { useMemo } from 'react';
import { LessonSkeleton } from '@/features/lesson/components/LessonSkeleton';
import { useProgress } from '@/features/progress/ProgressProvider';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { CardsScreen } from './CardsScreen';
import { ownWords } from './rules/savedWords';

/** Flashcards of the learner's saved words. */
export function SavedCardsScreen() {
  const { progress, ready, synced, cloud } = useProgress();
  const words = useMemo(() => ownWords(progress), [progress.word]);
  const day = useMemo(() => ({ title: 'My words', vocabulary: words }), [words]);

  // Same wait as useVocabularyBook: a new machine has no saved words until the cloud copy arrives.
  if (!ready || (cloud && !synced)) return <LessonSkeleton blocks={1} />;

  if (!words.length) {
    return (
      <>
        <PageHeader
          crumbs={[{ label: 'Vocabulary', href: '/vocabulary' }, { label: 'Flashcards' }]}
          title="Flashcards"
        />
        <div className="empty-state">
          <ChickSays pose="empty" line="noSavedWords" />
          <h3>No saved words yet</h3>
          <p>
            Select an English word in any lesson, then press “Save word” to see its meaning and keep it here.
          </p>
        </div>
      </>
    );
  }

  return <CardsScreen day={day} />;
}
