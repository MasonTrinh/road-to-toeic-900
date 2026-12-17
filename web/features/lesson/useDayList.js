'use client';

// Full content of the requested lessons. The home page passes only the slugs of the
// open Phase (at most 10 lessons), not the whole course. Loaded lessons are cached,
// so switching between Phases does not load them twice.
// Separate from DayProvider because this is the home page's concern, not one lesson's.

import { useEffect, useRef, useState } from 'react';
import { fetchDay } from './api';

export function useDayList(slugs) {
  const cache = useRef(new Map());
  const [, refresh] = useState(0);
  const key = slugs ? slugs.join(',') : '';

  useEffect(() => {
    if (!slugs) return undefined;
    const missing = slugs.filter((slug) => !cache.current.has(slug));
    if (!missing.length) return undefined;

    let alive = true;
    Promise.all(missing.map(async (slug) => [slug, await fetchDay(slug)])).then((loaded) => {
      if (!alive) return;
      for (const [slug, day] of loaded) cache.current.set(slug, day);
      refresh((n) => n + 1);
    });
    return () => {
      alive = false;
    };
    // `slugs` is a new array on every render; `key` is what says "the Phase changed".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const ready = Boolean(slugs) && slugs.every((slug) => cache.current.has(slug));
  const days = ready ? slugs.map((slug) => cache.current.get(slug)).filter(Boolean) : [];
  return { days, loading: !ready };
}
