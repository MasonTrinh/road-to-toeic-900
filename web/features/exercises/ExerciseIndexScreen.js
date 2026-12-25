'use client';

import { countExercises } from '@/features/lesson/rules/stats';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Badge } from '@/shared/ui/atoms/Badge';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { dayCrumbs } from '@/features/lesson/rules/crumbs';
import { isRewriteSet } from './exerciseRules';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';
import { setTaskLabel } from '@/features/questions/setKind';

const READING_PART = 7; // passages to read

/** List of grammar or reading sets of a Day. */
export function ExerciseIndexScreen({ slug, day }) {
  const { progress: state, ready } = useProgress();
  const reading = day.exercises.some((set) => set.part === 7);

  return (
    <>
      <PageHeader
        crumbs={dayCrumbs(slug, day, { label: reading ? 'Reading practice' : 'Grammar quiz' })}
        title={reading ? 'Reading practice' : 'Grammar quiz'}
        chick={{ pose: 'letter', line: 'exercises' }}
        subtitle={
          reading
            ? `${day.exercises.length} sets · ${countExercises(day)} reading questions`
            : `${day.exercises.length} sets · ${countExercises(day)} questions · choose the correct answer to complete each sentence`
        }
      />

      <div className="activity-grid set-collection" data-count={day.exercises.length}>
        {day.exercises.map((set) => {
          const total = set.questions.length;
          const done = ready ? set.questions.filter((q) => state.listen[q.id]?.correct).length : 0;
          const graded = !isRewriteSet(set);

          return (
            <NavCard
              key={set.id}
              href={`/day/${slug}/exercises/${setPathFromId(set.id)}`}
              art={<ChickScene pose={set.part === READING_PART ? 'letter' : 'quiz'} />}
              tone={set.part === READING_PART ? 'peach' : 'sky'}
              title={set.title}
              meta={setTaskLabel(set, { listening: false })}
              percent={graded && ready ? (done / total) * 100 : undefined}
              trailing={graded ? <CountBadge done={done} total={total} /> : <Badge>self-check</Badge>}
            />
          );
        })}
      </div>
    </>
  );
}
