'use client';

// Loads a lesson once in the layout and shares it with child screens via context.
// If each screen queried Firestore itself, every navigation would reload it.
//
// It also tells the home page how far the learner is in this lesson (CustomerProvider `dayPercent`),
// so the home page can draw its bars without loading any lesson.

import { createContext, useContext, useEffect, useMemo } from 'react';
import { useResource } from '@/adapters/hooks/useResource';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { summarize } from '@/features/lesson/rules/summarize';
import { fetchDay } from './loadLesson';

const DayContext = createContext(null);

/**
 * Reports the percent done of the open lesson. Waits until the progress is complete: a signed-in
 * learner on a new device has none until the first sync, and reporting 0 then would be wrong.
 */
function useReportDayPercent(day) {
  const { progress, ready, cloud, synced } = useProgress();
  const { setDayPercent } = useCustomer();
  const waiting = !ready || (cloud && !synced);

  useEffect(() => {
    if (day && !waiting) setDayPercent(day.slug, summarize(progress, day).percent);
  }, [day, progress, waiting, setDayPercent]);
}

export function DayProvider({ slug, children }) {
  const { data, error, loading, reload } = useResource(() => fetchDay(slug), [slug]);
  const day = data || null; // null while loading, if the lesson does not exist, or if the read failed (see `error`)
  useReportDayPercent(day);

  const value = useMemo(() => ({ day, loading, error, reload }), [day, loading, error, reload]);
  return <DayContext.Provider value={value}>{children}</DayContext.Provider>;
}

/** Returns `{ day, loading, error, reload }`; `day` is null while loading or if not found; `error` is an ApiError. */
export function useDay() {
  const ctx = useContext(DayContext);
  if (!ctx) throw new Error('useDay phải nằm trong <DayProvider>');
  return ctx;
}
