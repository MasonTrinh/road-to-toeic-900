'use client';

// One request that a screen shows: `{ data, error, loading, reload }`. Replaces the `alive` flag,
// `loading`/`error` state and retry counter that each screen used to write by hand.
//
//   const { data: days, error, loading, reload } = useResource(fetchDayIndex);
//   const { data: day } = useResource(() => fetchDay(slug), [slug]);   // loads again when `slug` changes
//
// `deps` must hold strings or numbers (they are compared as text). `enabled: false` waits (nothing is
// requested, `loading` stays false). `reload()` asks again: the old `data` stays on screen until the new
// answer arrives, and a failed request keeps its `error` until then. Show the error with
// `<ErrorScreen kind={errorKind(error)} onRetry={reload} />` (web/adapters/errors.js).

import { useCallback, useEffect, useRef, useState } from 'react';

export function useResource(load, deps = [], { enabled = true } = {}) {
  const key = deps.join('|');
  const [state, setState] = useState({ key, data: undefined, error: null });
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    loadRef.current().then(
      (data) => alive && setState({ key, data, error: null }),
      (error) => alive && setState({ key, data: undefined, error }),
    );
    return () => { alive = false; };
  }, [enabled, key, attempt]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null }));
    setAttempt((n) => n + 1);
  }, []);

  const current = state.key === key; // an answer for other deps is stale
  const data = current ? state.data : undefined;
  const error = current ? state.error : null;
  return { data, error, loading: enabled && data === undefined && !error, reload };
}
