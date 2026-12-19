'use client';

// Loads a lesson once in the layout and shares it with child screens via context.
// If each screen queried Firestore itself, every navigation would reload it.
//
// It also tells the home page how far the learner is in this lesson (CustomerProvider `dayPercent`),
// so the home page can draw its bars without loading any lesson.

import { createContext, useContext, useEffect, useState } from 'react';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { useProgress } from '@/features/progress/ProgressProvider';
import { summarize } from '@/features/progress/summarize';
import { fetchDay } from './api';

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
  const [state, setState] = useState({ day: null, loading: true, error: null });
  useReportDayPercent(state.day);

  useEffect(() => {
    let alive = true;
    setState({ day: null, loading: true, error: null });

    fetchDay(slug)
      .then((day) => alive && setState({ day, loading: false, error: null }))
      .catch((e) => alive && setState({ day: null, loading: false, error: e.message }));

    return () => {
      alive = false;
    };
  }, [slug]);

  return <DayContext.Provider value={state}>{children}</DayContext.Provider>;
}

/** Returns `{ day, loading, error }`; `day` is null while loading or if not found. */
export function useDay() {
  const ctx = useContext(DayContext);
  if (!ctx) throw new Error('useDay phải nằm trong <DayProvider>');
  return ctx;
}
