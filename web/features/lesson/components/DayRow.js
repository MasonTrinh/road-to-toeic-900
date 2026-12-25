'use client';

import { useCustomer } from '@/features/customer/CustomerProvider';
import { lessonCountsText } from '../rules/lessonCounts';
import { LessonNumberArt } from './LessonNumberArt';
import { NavCard } from '@/shared/ui/molecules/NavCard';

const DONE_PERCENT = 100;

/**
 * One lesson on the home page, built from the light lesson list (`/days`): no lesson content is loaded.
 *
 * The bar is the percent the lesson itself saved the last time it was open (CustomerProvider `dayPercent`);
 * a lesson never opened shows 0. `isNext` makes it the wide card with the chicken and a button.
 * @param {{day: object, isNext?: boolean}} props - `day` is one item of the lesson list.
 * @returns {JSX.Element} The card.
 */
export function DayRow({ day, isNext = false }) {
  const { dayPercent } = useCustomer();
  const percent = dayPercent[day.slug] || 0;
  const isDone = percent >= DONE_PERCENT;

  return (
    <NavCard
      href={`/day/${day.slug}`}
      leadBrand
      className={`lesson-card ${isNext ? 'is-next' : ''}`}
      art={<LessonNumberArt no={day.no} isNext={isNext} isDone={isDone} />}
      artLayout="side"
      tone={['mint', 'sky', 'lilac', 'peach', 'lemon'][(day.no - 1) % 5]}
      eyebrow={isNext && 'Up next'}
      action={isNext && (percent > 0 ? 'Continue' : 'Start')}
      title={
        <>
          {/* The picture shows the number; this says it to a screen reader. */}
          <span className="visually-hidden">{`${day.title}${isDone ? ', done' : ''}: `}</span>
          {day.subtitle}
        </>
      }
      meta={lessonCountsText(day)}
      percent={percent}
    />
  );
}
