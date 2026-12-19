'use client';

import { use } from 'react';
import { DayGate } from '@/features/lesson/components/DayGate';
import { ListenSetScreen } from '@/features/listening/ListenSetScreen';

export default function Page({ params }) {
  const { slug, setId } = use(params);
  return (
    <DayGate slug={slug}>
      {/* key={setId}: a new set rebuilds the screen. Without it, going from the last
          question of one set to the next stays in the same route segment, React
          keeps the old state and the new set opens at its last question. */}
      {(day) => <ListenSetScreen key={setId} slug={slug} setId={setId} day={day} />}
    </DayGate>
  );
}
