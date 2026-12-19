'use client';

import { useCustomer } from '@/features/customer/CustomerProvider';
import { LessonNumberArt } from './LessonNumberArt';
import { NavCard } from '@/shared/ui/molecules/NavCard';

/**
 * One lesson on the home page, built from the light lesson list (`/days`): no lesson content is loaded.
 *
 * The bar is the percent the lesson itself saved the last time it was open (CustomerProvider `dayPercent`);
 * a lesson never opened shows 0.
 */
export function DayRow({ day }) {
  const { dayPercent } = useCustomer();
  const { grammar = 0, vocabulary = 0, exercises = 0, listening = 0 } = day.counts;

  return (
    <NavCard
      href={`/day/${day.slug}`}
      leadBrand
      art={<LessonNumberArt no={day.no} />}
      artLayout="side"
      tone={['mint', 'sky', 'lilac', 'peach', 'lemon'][(day.no - 1) % 5]}
      title={`${day.title} — ${day.subtitle}`}
      // List only what the lesson has: "0 words" would be noise.
      meta={[
        grammar > 0 && `${grammar} structures`,
        vocabulary > 0 && `${vocabulary} words`,
        exercises > 0 && `${exercises} ${day.exerciseLabel ? 'reading questions' : 'grammar questions'}`,
        listening > 0 && `${listening} listening questions`,
      ]
        .filter(Boolean)
        .join(' · ')}
      percent={dayPercent[day.slug] || 0}
    />
  );
}
