'use client';

import { countQuestions } from '@/features/lesson/rules/stats';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Badge } from '@/shared/ui/atoms/Badge';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { dayCrumbs } from '@/features/lesson/rules/crumbs';
import { countCorrect, isGradable } from './listeningRules';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';
import { setTaskLabel } from '@/features/questions/setKind';

/** List of listening sets of a Day. */
export function ListenIndexScreen({ slug, day }) {
  const { progress: state, ready } = useProgress();

  return (
    <>
      <PageHeader
        crumbs={dayCrumbs(slug, day, { label: 'Listening practice' })}
        title="Listening practice"
        chick={{ pose: 'listening', line: 'listening' }}
        subtitle={`${day.listening.length} sets · ${countQuestions(day)} questions`}
      />

      <div className="activity-grid set-collection" data-count={day.listening.length}>
        {day.listening.map((set) => {
          const path = setPathFromId(set.id);
          const done = ready ? countCorrect(set, state.listen) : 0;
          const total = set.questions.length;

          return (
            <NavCard
              key={set.id}
              href={`/day/${slug}/listen/${path}`}
              art={
                <ChickScene
                  pose={path === 'vocab' ? 'lookup' : isGradable(set) || path.startsWith('hw') ? 'photo' : 'write'}
                />
              }
              tone={path === 'vocab' ? 'mint' : path.startsWith('hw') ? 'lilac' : 'sky'}
              title={set.title}
              meta={setTaskLabel(set, { listening: true, dictation: !isGradable(set) })}
              percent={isGradable(set) && ready ? (done / total) * 100 : undefined}
              trailing={
                isGradable(set) ? <CountBadge done={done} total={total} /> : <Badge tone="warning">no answer key</Badge>
              }
            />
          );
        })}
      </div>
    </>
  );
}
