'use client';

import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { LeaderboardButton } from '@/features/leaderboard/LeaderboardButton';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { LessonNumberArt } from './components/LessonNumberArt';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { RoadArt } from '@/shared/ui/molecules/RoadArt';
import { DayRow } from './components/DayRow';
import { LessonListSkeleton } from './components/LessonListSkeleton';
import { useDesign } from '@/features/appearance/DesignProvider';
import { CLASSIC, WHITEBOARD } from '@/features/appearance/designs';
import { phaseRangeText } from './rules/phases';
import { useLessonList } from './state/useLessonList';
import { useSlidingHighlight } from '@/shared/ui/hooks/useSlidingHighlight';

// Downloads of their own: a learner on the classic design never fetches them.
const BoardLessonList = dynamic(() => import('./components/BoardLessonList').then((file) => file.BoardLessonList));
const TileLessonList = dynamic(() => import('./components/TileLessonList').then((file) => file.TileLessonList));

/**
 * One number at the top of the page. While loading, show a placeholder, NOT 0:
 * "0 words" is false, and the reader may believe it before the real number arrives.
 */
function Stat({ value, label, loading }) {
  return (
    <div className="stat">
      <b>{loading ? <Skeleton width={36} height={29} style={{ margin: '0 auto' }} /> : value}</b>
      <span>{label}</span>
    </div>
  );
}

/**
 * The lesson list, in the design the learner chose. All designs draw the same `useLessonList`.
 * @returns {JSX.Element} The screen.
 */
export function HomeScreen() {
  const list = useLessonList();
  const design = useDesign();
  if (design === WHITEBOARD) return <BoardLessonList list={list} />;
  return design === CLASSIC ? <ClassicLessonList list={list} /> : <TileLessonList list={list} />;
}

/**
 * The classic design: the road on the left, the Phase tabs and the cards on the right.
 * @param {{list: object}} props - The answer of useLessonList().
 * @returns {JSX.Element} The screen.
 */
function ClassicLessonList({ list }) {
  const { phases, active, next, loading, error, reload, totals, nextNumber, choosePhase } = list;
  const phaseRow = useRef(null);
  // The row appears after loading, so loading is part of what moves the highlight.
  const highlight = useSlidingHighlight(phaseRow, '.home-phase.is-active', `${loading}:${active?.phase}`);

  return (
    <div className="home-dashboard">
      <aside className="home-summary">
        <div className="hero home-intro">
          <div className="home-intro-copy">
            <span className="eyebrow">Road to TOEIC 900</span> {/* // clean-code-ok: product name */}
            <h1>Choose a lesson to get started</h1>
            <div className="stat-row">
              <Stat value={totals.lessons} label="lessons" loading={loading} />
              <Stat value={totals.words} label="words" loading={loading} />
              <Stat value={totals.listening} label="Listening" loading={loading} />
            </div>
          </div>
          <ChickScene pose="climb" className="study-art" />
          <RoadArt phase={active?.phase} />
        </div>
      </aside>
      <div className="home-catalog">
        {loading ? (
          <LessonListSkeleton />
        ) : error ? (
          <ErrorScreen
            compact
            kind={errorKind(error)}
            onRetry={reload}
            details={errorDetails(error, 'GET /app/v1/days')}
          />
        ) : (
          <div className="stack">
            <div className="home-phase-bar">
              <div className="home-phases" role="group" aria-label="Study phases" ref={phaseRow}>
                {highlight && <span className="sliding-highlight" aria-hidden="true" style={highlight} />}
                {phases.map((group) => (
                  <button
                    key={group.phase}
                    type="button"
                    className={`home-phase ${active?.phase === group.phase ? 'is-active' : ''}`}
                    aria-pressed={active?.phase === group.phase}
                    onClick={() => choosePhase(group.phase)}
                  >
                    <b>{`Phase ${group.phase}`}</b>
                    <span className="caption">{phaseRangeText(group)}</span>
                  </button>
                ))}
              </div>
              <LeaderboardButton />
            </div>

            <div className="lesson-grid">
              {next && <DayRow day={next} isNext />}
              {(active?.days || [])
                .filter((day) => day !== next)
                .map((day) => (
                  <DayRow key={day.slug} day={day} />
                ))}

              {/* The "next lesson" card only appears once the lesson count is known: while
              loading it would be numbered 01 and then jump, looking like a bug. */}
              {nextNumber && (
                <NavCard
                  empty
                  art={<LessonNumberArt no={nextNumber} />}
                  artLayout="side"
                  className="lesson-card"
                  tone="mint"
                  title="Next lesson"
                  meta="Material not available yet"
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
