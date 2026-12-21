'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { countExercises } from '@/features/lesson/rules/stats';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Badge } from '@/shared/ui/atoms/Badge';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { LearningArt } from '@/shared/ui/atoms/LearningArt';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { dayCrumbs } from '@/features/lesson/rules/crumbs';
import { isRewriteSet } from './exerciseRules';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';
import { setTaskLabel } from '@/features/questions/setKind';

/** List of grammar or reading sets of a Day. */
export function ExerciseIndexScreen({ slug, day }) {
  const t = useTranslation();
  const { progress: state, ready } = useProgress();
  const reading = day.exercises.some((set) => set.part === 7);

  return (
    <>
      <PageHeader
        crumbs={dayCrumbs(t, slug, day, { label: reading ? t('Reading practice') : t('Grammar quiz') })}
        title={reading ? t('Reading practice') : t('Grammar quiz')}
        subtitle={
          reading
            ? t('{0} sets · {1} reading questions', [day.exercises.length, countExercises(day)])
            : t('{0} sets · {1} questions · choose the correct answer to complete each sentence', [
                day.exercises.length,
                countExercises(day),
              ])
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
              art={<LearningArt kind={set.part === 7 ? 'book' : 'quiz'} />}
              tone={set.part === 7 ? 'peach' : 'sky'}
              title={set.title}
              meta={setTaskLabel(set, { listening: false }) && t(setTaskLabel(set, { listening: false }))}
              percent={graded && ready ? (done / total) * 100 : undefined}
              trailing={graded ? <CountBadge done={done} total={total} /> : <Badge>{t('self-check')}</Badge>}
            />
          );
        })}
      </div>
    </>
  );
}
