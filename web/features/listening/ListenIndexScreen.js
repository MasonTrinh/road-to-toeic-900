'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { countQuestions } from '@/features/lesson/stats';
import { useProgress } from '@/features/progress/ProgressProvider';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Callout } from '@/shared/ui/atoms/Callout';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { LearningArt } from '@/shared/ui/atoms/LearningArt';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { countCorrect, isGradable } from './rules';

/** Tells the learner which sets cannot be graded: dictation sets and choice sets without answers. */
function NoAnswersNote({ sets }) {
  const t = useTranslation();
  const ungradedSets = sets.filter((s) => !isGradable(s));
  const noKey = ungradedSets.filter((s) => s.mode !== 'choice');
  const ungraded = ungradedSets.filter((s) => s.mode === 'choice');
  const names = (list) => list.map((s) => s.title).join(', ');
  if (!ungradedSets.length) return null;

  return (
    <Callout style={{ marginTop: 'var(--space-6)' }}>
      <div className="stack" style={{ gap: 'var(--space-2)' }}>
        {ungraded.length > 0 && (
          <p>{t('These sets save your choices without grading. The official answer key is unavailable.')} {names(ungraded)}.</p>
        )}
        {noKey.length > 0 && (
          <p>
            <strong>{t('No answer key')}</strong>{t('. Listen and transcribe, then compare with the audio transcript:')}{' '}
            {names(noKey)}.
          </p>
        )}
      </div>
    </Callout>
  );
}

export function ListenIndexScreen({ slug, day }) {
  const t = useTranslation();
  const { progress: state, ready } = useProgress();

  return (
    <>
      <PageHeader
        eyebrow={day.title}
        title={t('Listening practice')}
        subtitle={t('{0} sets · {1} questions', [day.listening.length, countQuestions(day)])}
      />

      <div className="activity-grid set-collection" data-count={day.listening.length}>
        {day.listening.map((set) => {
          const done = ready ? countCorrect(set, state.listen) : 0;
          const total = set.questions.length;

          return (
            <NavCard
              key={set.id}
              href={`/day/${slug}/listen/${set.code}`}
              art={<LearningArt kind={set.code === 'vocab' ? 'vocab' : set.code.startsWith('hw') ? 'headphones' : set.mode === 'dictation' ? 'dictation' : 'headphones'} />}
              tone={set.code === 'vocab' ? 'mint' : set.code.startsWith('hw') ? 'lilac' : 'sky'}
              title={set.title}
              meta={set.subtitle}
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
