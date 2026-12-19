'use client';

// A list read one page after another, with a "Load more" button: the first page loads by itself,
// `loadMore()` appends the next one.
//
//   const { items, error, loading, hasMore, loadMore, loadingMore, moreError, reload } =
//     usePagedResource((after) => getVocabularyPage(after).then(({ words, next }) => ({ items: words, next })), []);
//
// `loadPage(cursor)` returns `{ items, next }`; `cursor` is undefined for the first page and `next` is
// null on the last. `deps` and `enabled` work as in useResource (a change of `deps` starts the list
// again). A failed first page is `error` (show an ErrorScreen); a failed later page is `moreError`: the
// items already shown stay and calling `loadMore()` again retries.

import { useCallback, useEffect, useRef, useState } from 'react';

const EMPTY = { items: [], next: null, error: null, loaded: false, loadingMore: false, moreError: null };

export function usePagedResource(loadPage, deps = [], { enabled = true } = {}) {
  const key = deps.join('|');
  const [state, setState] = useState({ key, ...EMPTY });
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(loadPage);
  loadRef.current = loadPage;

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    loadRef.current(undefined).then(
      ({ items, next }) => alive && setState({ key, ...EMPTY, items, next, loaded: true }),
      (error) => alive && setState({ key, ...EMPTY, error }),
    );
    return () => { alive = false; };
  }, [enabled, key, attempt]);

  const current = state.key === key;
  const view = current ? state : { key, ...EMPTY };

  const loadMore = useCallback(async () => {
    if (!view.next || view.loadingMore) return;
    setState((s) => ({ ...s, loadingMore: true, moreError: null }));
    try {
      const page = await loadRef.current(view.next);
      setState((s) => (s.key === key ? { ...s, items: [...s.items, ...page.items], next: page.next, loadingMore: false } : s));
    } catch (error) {
      setState((s) => (s.key === key ? { ...s, loadingMore: false, moreError: error } : s));
    }
  }, [view.next, view.loadingMore, key]);

  const reload = useCallback(() => {
    setState({ key, ...EMPTY });
    setAttempt((n) => n + 1);
  }, [key]);

  return {
    items: view.items,
    error: view.error,
    loading: enabled && !view.loaded && !view.error,
    hasMore: Boolean(view.next),
    loadMore,
    loadingMore: view.loadingMore,
    moreError: view.moreError,
    reload,
  };
}
