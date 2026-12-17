'use client';

import { useProgress } from '@/features/progress/ProgressProvider';
import { summarize } from '@/features/progress/summarize';
import { LessonNumberArt } from './LessonNumberArt';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { countExercises, countQuestions } from './stats';

/**
 * One lesson on the home page.
 *
 * Progress comes from the shared store, counted only over this lesson's items.
 */
export function DayRow({ day }) {
  const { progress: state, ready } = useProgress();
  const s = summarize(state, day);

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
        day.grammar.length > 0 && `${day.grammar.length} structures`,
        day.vocabulary.length > 0 && `${day.vocabulary.length} words`,
        countExercises(day) > 0 && `${countExercises(day)} ${day.exercises.some((set) => set.part === 7) ? 'reading questions' : 'grammar questions'}`,
        countQuestions(day) > 0 && `${countQuestions(day)} listening questions`,
      ]
        .filter(Boolean)
        .join(' · ')}
      percent={ready ? s.percent : 0}
    />
  );
}
