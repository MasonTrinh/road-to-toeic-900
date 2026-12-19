'use client';

import { use } from 'react';
import { DayGate } from '@/features/lesson/components/DayGate';
import { ExerciseSetScreen } from '@/features/exercises/ExerciseSetScreen';

export default function Page({ params }) {
  const { slug, setId } = use(params);
  return (
    <DayGate slug={slug}>
      {/* key={setId}: another set remounts the screen, so the old question position is not kept. */}
      {(day) => <ExerciseSetScreen key={setId} slug={slug} setId={setId} day={day} />}
    </DayGate>
  );
}
