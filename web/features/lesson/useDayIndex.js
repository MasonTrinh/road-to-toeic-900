'use client';

// Light lesson list (names and counts) for the drawer and the home page. It holds no lesson
// content: a lesson's content loads in DayProvider when it is opened.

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
