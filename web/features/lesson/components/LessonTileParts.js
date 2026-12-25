'use client';

// What the lesson lists of the Whiteboard, Neobrutalism and Playful Pop designs have in common.

import { useCustomer } from '@/features/customer/CustomerProvider';
import { lessonActivities } from '../rules/activities';

export const DONE_PERCENT = 100;

/**
 * The lesson's name; its number is drawn beside it, so only a screen reader gets it here.
 * @param {{day: {title: string, subtitle: string}}} props - One item of the lesson list.
 * @returns {JSX.Element} The words.
 */
export function LessonName({ day }) {
  return (
    <>
      <span className="visually-hidden">{`${day.title}: `}</span>
      {day.subtitle}
    </>
  );
}

/**
 * How far the learner is, as answer bubbles: as many as the lesson has activities, filled from the left. The list knows
 * one percent per lesson, not which activity is done, so a bubble does not stand for a given activity.
 * @param {{day: object, percent: number}} props - `percent` 0 to 100.
 * @returns {JSX.Element} The bubbles.
 */
export function Bubbles({ day, percent }) {
  const count = lessonActivities(day).length;
  const filled = (percent / DONE_PERCENT) * count;
  return (
    <span className="tile-bubbles" role="img" aria-label={`${Math.round(percent)}% done`}>
      {Array.from({ length: count }, (_, index) => (
        <i key={index} style={{ '--share': Math.max(0, Math.min(1, filled - index)) }} />
      ))}
    </span>
  );
}

/**
 * Percent done the lesson saved the last time it was open.
 * @param {{slug: string}} day - One item of the lesson list.
 * @returns {number} 0 to 100; 0 for a lesson never opened.
 */
export function usePercentOf(day) {
  return useCustomer().dayPercent[day.slug] || 0;
}
