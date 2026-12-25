'use client';

import dynamic from 'next/dynamic';
import { useDesign } from '@/features/appearance/DesignProvider';
import { CLASSIC, WHITEBOARD } from '@/features/appearance/designs';
import { useProgress } from '@/features/progress/ProgressProvider';
import { summarize } from '@/features/lesson/rules/summarize';
import { Badge } from '@/shared/ui/atoms/Badge';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Section } from '@/shared/ui/atoms/Section';
import { CountBadge } from '@/shared/ui/molecules/CountBadge';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { PageHeader } from '@/shared/ui/molecules/PageHeader';
import { overviewActivities } from './rules/overview';

// Downloads of their own, as TileLessonList.
const BoardDayOverview = dynamic(() => import('./components/BoardDayOverview').then((file) => file.BoardDayOverview));
const TileDayOverview = dynamic(() => import('./components/TileDayOverview').then((file) => file.TileDayOverview));
const WHOLE = 100; // percent

/**
 * Overview of one Day: its activities and progress, in the design the learner chose.
 * @param {{slug: string, day: object}} props - The lesson.
 * @returns {JSX.Element} The screen.
 */
export function DayOverviewScreen({ slug, day }) {
  const { progress: state, ready } = useProgress();
  const design = useDesign();
  const s = summarize(state, day);
  const activities = overviewActivities(slug, day, s);
  const percent = ready ? s.percent : 0;

  if (design !== CLASSIC) {
    const Overview = design === WHITEBOARD ? BoardDayOverview : TileDayOverview;
    return <Overview day={day} activities={activities} percent={percent} ready={ready} />;
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Lessons', href: '/lessons' }, { label: `Lesson ${day.no}` }]}
        title={day.title}
        subtitle={day.subtitle}
      >
        <div style={{ marginTop: 'var(--space-5)' }}>
          <Progress percent={percent} label="Progress" />
        </div>
      </PageHeader>

      <Section
        title="Lesson activities"
        lead="Work from top to bottom: start with theory and finish with listening practice."
      >
        <div className="activity-grid lesson-activity-grid" data-count={activities.length}>
          {activities.map(({ key, href, pose, tone, title, meta, note, done, total }) => (
            <NavCard
              key={key}
              href={href}
              art={<ChickScene pose={pose} />}
              tone={tone}
              title={title}
              meta={meta}
              percent={note ? undefined : ready ? percentOf(done, total) : 0}
              trailing={note ? <Badge>{note}</Badge> : <CountBadge done={done} total={total} />}
            />
          ))}
        </div>
      </Section>
    </>
  );
}

/**
 * The share of an activity that is done.
 * @param {number} done - 12
 * @param {number} total - 60; 0 for an activity without a count.
 * @returns {number} 20
 */
function percentOf(done, total) {
  return total ? (done / total) * WHOLE : 0;
}
