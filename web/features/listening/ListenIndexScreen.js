'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { countQuestions } from '@/features/lesson/rules/stats';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Callout } from '@/shared/ui/atoms/Callout';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { LearningArt } from '@/shared/ui/atoms/LearningArt';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { dayCrumbs } from '@/features/lesson/rules/crumbs';
import { countCorrect, isGradable } from './listeningRules';
import { setPathFromId } from '@road-to-toeic/shared/setPath.js';
import { setTaskLabel } from '@/features/questions/setKind';

/** Tells the learner which sets have no answers: they are dictation only. */
function NoAnswersNote({ sets }) {
  const t = useTranslation();
  const noKey = sets.filter((s) => !isGradable(s));
  if (!noKey.length) return null;

  return (
    <Callout style={{ marginTop: 'var(--space-6)' }}>
      <p>
        <strong>{t('No answer key')}</strong>
        {t('. Listen and transcribe, then compare with the audio transcript:')} {noKey.map((s) => s.title).join(', ')}.
      </p>
    </Callout>
  );
}

/** List of listening sets of a Day. */
export function ListenIndexScreen({ slug, day }) {
  const t = useTranslation();
  const { progress: state, ready } = useProgress();

  return (
    <>
      <PageHeader
        crumbs={dayCrumbs(t, slug, day, { label: t('Listening practice') })}
        title={t('Listening practice')}
        subtitle={t('{0} sets · {1} questions', [day.listening.length, countQuestions(day)])}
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
                <LearningArt
                  kind={
                    path === 'vocab'
                      ? 'vocab'
                      : path.startsWith('hw')
                        ? 'headphones'
                        : isGradable(set)
                          ? 'headphones'
                          : 'dictation'
                  }
                />
              }
              tone={path === 'vocab' ? 'mint' : path.startsWith('hw') ? 'lilac' : 'sky'}
              title={set.title}
              meta={t(setTaskLabel(set, { listening: true, dictation: !isGradable(set) }))}
              percent={isGradable(set) && ready ? (done / total) * 100 : undefined}
              trailing={
                isGradable(set) ? (
                  <CountBadge done={done} total={total} />
                ) : (
                  <Badge tone="warning">{t('no answer key')}</Badge>
                )
              }
            />
          );
        })}
      </div>

      <NoAnswersNote sets={day.listening} />
    </>
  );
}
