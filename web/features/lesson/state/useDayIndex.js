'use client';

// Light lesson list (names and counts) for the drawer and the home page. It holds no lesson
// content: a lesson's content loads in DayProvider when it is opened.

import { useResource } from '@/adapters/hooks/useResource';
import { fetchDayIndex } from './loadLesson';

/** `{ days, loading, error, reload }`: `days` is empty while loading and when the read failed (see `error`). */
export function useDayIndex() {
  const { data, error, loading, reload } = useResource(fetchDayIndex);
  return { days: data || [], loading, error, reload };
}
