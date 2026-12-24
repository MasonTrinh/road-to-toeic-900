'use client';

import { useProgress } from '@/features/progress/ProgressProvider';
import { summarize } from '@/features/lesson/rules/summarize';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Section } from '@/shared/ui/atoms/Section';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { LearningArt } from '@/shared/ui/atoms/LearningArt';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { countExercises, countQuestions } from './rules/stats';

const percentOf = (done, total) => (total ? (done / total) * 100 : 0);

const READING_PART = 7;

/** Overview of one Day: its activities and progress. */
export function DayOverviewScreen({ slug, day }) {
  const { progress: state, ready } = useProgress();
  const s = summarize(state, day);
  const activityCount =
    Number(day.has('grammar') || day.has('theory')) +
    Number(day.has('vocabulary')) * 3 +
    ['exercises', 'listening'].filter((name) => day.has(name)).length;
  const base = `/day/${slug}`;
  const hasReadingExercises = day.exercises.some((set) => set.part === READING_PART);

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Lessons', href: '/lessons' }, { label: `Lesson ${day.no}` }]}
        title={day.title}
        subtitle={day.subtitle}
      >
        <div style={{ marginTop: 'var(--space-5)' }}>
          <Progress percent={ready ? s.percent : 0} label="Progress" />
        </div>
      </PageHeader>

      <Section
        title="Lesson activities"
        lead="Work from top to bottom: start with theory and finish with listening practice."
      >
        <div className="activity-grid lesson-activity-grid" data-count={activityCount}>
          {(day.has('grammar') || day.has('theory')) && (
            <NavCard
              href={`${base}/theory`}
              art={<LearningArt kind="book" />}
              tone="mint"
              title="Theory"
              meta={[
                day.grammar.length > 0 && `${day.grammar.length} grammar structures`,
                day.theory.length > 0 && `${day.theory.length} theory sections`,
              ]
                .filter(Boolean)
                .join(' · ')}
              trailing={<Badge>read</Badge>}
            />
          )}

          {day.has('vocabulary') && (
            <>
              <NavCard
                href={`${base}/cards`}
                art={<LearningArt kind="cards" />}
                tone="sky"
                title="Flashcards"
                meta="Word and IPA on the front; flip to see the meaning"
                percent={ready ? percentOf(s.known, s.total) : 0}
                trailing={<CountBadge done={s.known} total={s.total} />}
              />

              <NavCard
                href={`${base}/game`}
                art={<LearningArt kind="game" />}
                tone="lilac"
                title="Vocabulary game"
                meta="Listening, spelling, matching and arcade games · missed words return to your To learn flashcards"
                trailing={<Badge>play</Badge>}
              />
            </>
          )}

          {day.has('exercises') && (
            <NavCard
              href={`${base}/exercises`}
              art={<LearningArt kind={hasReadingExercises ? 'book' : 'quiz'} />}
              tone="peach"
              title={hasReadingExercises ? 'Reading practice' : 'Grammar quiz'}
              meta={
                hasReadingExercises
                  ? `${day.exercises.length} sets · ${countExercises(day)} reading questions`
                  : `${day.exercises.length} sets · ${countExercises(day)} questions · choose an answer to complete the sentence`
              }
              percent={ready ? percentOf(s.drillDone, s.drillTotal) : 0}
              trailing={<CountBadge done={s.drillDone} total={s.drillTotal} />}
            />
          )}

          {day.has('listening') && (
            <NavCard
              href={`${base}/listen`}
              art={<LearningArt kind="headphones" />}
              tone="lilac"
              title="Listening practice"
              meta={`${day.listening.length} sets · ${countQuestions(day)} questions`}
              percent={ready ? percentOf(s.listenDone, s.listenTotal) : 0}
              trailing={<CountBadge done={s.listenDone} total={s.listenTotal} />}
            />
          )}

          {day.has('vocabulary') && (
            <NavCard
              href={`${base}/vocab`}
              art={<LearningArt kind="vocab" />}
              tone="mint"
              title="Vocabulary list"
              meta={`Browse ${day.vocabulary.length} words · UK/US IPA · filter by learning status`}
              trailing={<Badge>browse</Badge>}
            />
          )}
        </div>
      </Section>

    </>
  );
}
