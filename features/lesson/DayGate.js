'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
// Gate for each lesson screen: render only after the content has loaded.
// In one place so 9 screens do not repeat the loading / not found check.

import { Notice } from '@/shared/ui/atoms/Notice';
import { LessonSkeleton } from './LessonSkeleton';
import { useDay } from './DayProvider';

export function DayGate({ slug, children }) {
  const t = useTranslation();
  const { day, loading, error } = useDay();

  if (loading) {
    return <LessonSkeleton />;
  }

  if (error || !day) {
    return (
      <div className="page-head">
        <Notice>
          {error ? t('Unable to load content: {0}', [error]) : t('Lesson not found: "{0}".', [slug])}
        </Notice>
      </div>
    );
  }

  return children(day);
}
