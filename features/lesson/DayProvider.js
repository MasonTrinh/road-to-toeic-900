'use client';

// Loads a lesson once in the layout and shares it with child screens via context.
// If each screen queried Firestore itself, every navigation would reload it.

import { createContext, useContext, useEffect, useState } from 'react';
import { fetchDay } from './api';

const DayContext = createContext(null);

export function DayProvider({ slug, children }) {
  const [state, setState] = useState({ day: null, loading: true, error: null });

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
