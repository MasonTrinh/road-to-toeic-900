'use client';

// Light lesson list (names and counts) for the drawer and the home page. Kept apart
// from useDayList, which loads full lesson content.

import { useEffect, useState } from 'react';
import { fetchDayIndex } from './api';

export function useDayIndex() {
  const [days, setDays] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchDayIndex()
      .then((list) => alive && setDays(list))
      .catch(() => alive && setDays([]));
    return () => {
      alive = false;
    };
  }, []);

  return { days: days || [], loading: days === null };
}
