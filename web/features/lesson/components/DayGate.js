'use client';

// Gate for each lesson screen: render only after the content has loaded.
// In one place so 9 screens do not repeat the loading / not found check.

import { errorDetails, errorKind } from '@/adapters/errors';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { LessonSkeleton } from './LessonSkeleton';
import { useDay } from '../state/DayProvider';

export function DayGate({ slug, children }) {
  const { day, loading, error, reload } = useDay();

  if (loading) return <LessonSkeleton />;
  if (error) return <ErrorScreen compact kind={errorKind(error)} onRetry={reload} details={errorDetails(error, `lesson ${slug}`)} />;
  if (!day) return <ErrorScreen compact kind="404" />;

  return children(day);
}
