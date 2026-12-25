'use client';

import { useState, useRef } from 'react';
import { errorDetails, errorKind } from '@/adapters/errors';
import { LeaderboardButton } from '@/features/leaderboard/LeaderboardButton';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { NavCardSkeleton } from '@/shared/ui/molecules/NavCardSkeleton';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { LessonNumberArt } from './components/LessonNumberArt';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { RoadArt } from '@/shared/ui/molecules/RoadArt';
import { DayRow } from './components/DayRow';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { useDayIndex } from './state/useDayIndex';
import { lessonPhases } from './rules/phases';
import { nextLesson } from './rules/nextLesson';
import { useSlidingHighlight } from '@/shared/ui/hooks/useSlidingHighlight';

/** Lessons in one Phase, for the loading placeholders. */
const CARDS_PER_PHASE = 10;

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

export function HomeScreen() {
  // Light list of ALL lessons (name and counts only): it feeds the Phase tabs, the header numbers
  // and the lesson cards. No lesson content is loaded here; a lesson loads when it is opened.
  const { days: index, loading: indexLoading, error: indexError, reload: reloadIndex } = useDayIndex();
  const { lastPhase, dayPercent, ready: customerReady, setLastPhase } = useCustomer();
  const [selectedPhase, setSelectedPhase] = useState(null);
  const phases = lessonPhases(index);
  const latest = phases.at(-1);
  // The Phase just clicked, then the saved one (localStorage, or the customer doc when
  // signed in). If neither matches, open Phase 1: do not guess the latest Phase.
  const active = phases.find((group) => group.phase === (selectedPhase ?? lastPhase)) || phases[0];
  const next = active?.days.find((day) => day === nextLesson(index, dayPercent));
  const loading = indexLoading || !customerReady;
  const phaseRow = useRef(null);
  // The row appears after loading, so loading is part of what moves the highlight.
  const highlight = useSlidingHighlight(phaseRow, '.home-phase.is-active', `${loading}:${active?.phase}`);
  const totalVocab = index.reduce((n, d) => n + (d.counts.vocabulary || 0), 0);
  const totalAudio = index.reduce((n, d) => n + (d.counts.listening || 0), 0);

  return (
    <div className="home-dashboard">
      <aside className="home-summary">
        <div className="hero home-intro">
          <div className="home-intro-copy">
            <span className="eyebrow">Road to TOEIC 900</span> {/* // clean-code-ok: product name */}
            <h1>Choose a lesson to get started</h1>
            <div className="stat-row">
              <Stat value={index.length} label="lessons" loading={loading} />
              <Stat value={totalVocab} label="words" loading={loading} />
              <Stat value={totalAudio} label="Listening" loading={loading} />
            </div>
          </div>
          <ChickScene pose="climb" className="study-art" />
          <RoadArt phase={active?.phase} />
        </div>
      </aside>
      <div className="home-catalog">
        {loading ? (
          <LoadingBlock label="Loading lessons">
            {/* As many placeholders as one Phase has cards, so the page does not jump when they arrive. */}
            <div className="lesson-grid">
              {Array.from({ length: CARDS_PER_PHASE }, (_, index) => (
                <NavCardSkeleton key={index} />
              ))}
            </div>
          </LoadingBlock>
        ) : indexError ? (
          <ErrorScreen
            compact
            kind={errorKind(indexError)}
            onRetry={reloadIndex}
            details={errorDetails(indexError, 'GET /app/v1/days')}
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
                    onClick={() => {
                      setSelectedPhase(group.phase);
                      setLastPhase(group.phase);
                    }}
                  >
                    <b>{`Phase ${group.phase}`}</b>
                    <span className="caption">
                      {group.days.length === 1
                        ? `Lesson ${group.days[0].no}`
                        : `Lessons ${group.days[0].no}–${group.days.at(-1).no}`}
                    </span>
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
              {active && active.phase === latest.phase && (
                <NavCard
                  empty
                  art={<LessonNumberArt no={Math.max(...index.map((day) => day.no)) + 1} />}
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
