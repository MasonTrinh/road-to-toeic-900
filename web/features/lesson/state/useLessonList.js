'use client';

import { useState } from 'react';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { nextLesson } from '../rules/nextLesson';
import { lessonPhases } from '../rules/phases';
import { useDayIndex } from './useDayIndex';

/**
 * Everything the lesson list shows, for both designs. It reads the light list of ALL lessons (name and counts only): a
 * lesson's content loads when it is opened.
 * @returns {{phases: object[], active: ?object, next: ?object, loading: boolean, error: ?Error, reload: () => void,
 *   totals: {lessons: number, words: number, listening: number}, nextNumber: ?number,
 *   choosePhase: (phase: number) => void}} `active` is the open Phase; `next` the lesson to do next when it is in that
 *   Phase; `nextNumber` the lesson still to come, only in the last Phase.
 */
export function useLessonList() {
  const { days: index, loading: indexLoading, error, reload } = useDayIndex();
  const { lastPhase, dayPercent, ready: customerReady, setLastPhase } = useCustomer();
  const [selectedPhase, setSelectedPhase] = useState(null);
  const phases = lessonPhases(index);
  // The Phase just clicked, then the saved one (localStorage, or the customer doc when
  // signed in). If neither matches, open Phase 1: do not guess the latest Phase.
  const active = phases.find((group) => group.phase === (selectedPhase ?? lastPhase)) || phases[0];
  const next = active?.days.find((day) => day === nextLesson(index, dayPercent));
  const isLastPhase = Boolean(active) && active.phase === phases.at(-1).phase;

  return {
    phases,
    active,
    next,
    loading: indexLoading || !customerReady,
    error,
    reload,
    totals: {
      lessons: index.length,
      words: totalOf(index, 'vocabulary'),
      listening: totalOf(index, 'listening'),
    },
    nextNumber: isLastPhase ? Math.max(...index.map((day) => day.no)) + 1 : null,
    choosePhase: (phase) => {
      setSelectedPhase(phase);
      setLastPhase(phase);
    },
  };
}

/**
 * How many of one thing all lessons hold together.
 * @param {{counts: object}[]} days - The lesson list.
 * @param {string} name - A key of `counts`, e.g. "vocabulary".
 * @returns {number} The sum.
 */
function totalOf(days, name) {
  return days.reduce((sum, day) => sum + (day.counts[name] || 0), 0);
}
