'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { useState } from 'react';
import { LeaderboardButton } from '@/features/leaderboard/LeaderboardButton';
import { EventGreeting } from '@/shared/ui/atoms/EventGreeting';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { NavCard } from '@/shared/ui/molecules/NavCard';
import { NavCardSkeleton } from '@/shared/ui/molecules/NavCardSkeleton';
import { LessonNumberArt } from './LessonNumberArt';
import { StudyArt } from '@/shared/ui/molecules/StudyArt';
import { RoadArt } from '@/shared/ui/molecules/RoadArt';
import { DayRow } from './DayRow';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { useDayIndex } from './useDayIndex';
import { useDayList } from './useDayList';
import { lessonPhases } from './phases';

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
  const t = useTranslation();
  // Light list of ALL lessons (name and counts only) for the Phase tabs and the header
  // numbers; full content is loaded only for the open Phase.
  const { days: index, loading: indexLoading } = useDayIndex();
  const { lastPhase, ready: customerReady, setLastPhase } = useCustomer();
  const [selectedPhase, setSelectedPhase] = useState(null);
  const phases = lessonPhases(index);
  const latest = phases.at(-1);
  // The Phase just clicked, then the saved one (localStorage, or the customer doc when
  // signed in). If neither matches, open Phase 1: do not guess the latest Phase.
  const active = phases.find((group) => group.phase === (selectedPhase ?? lastPhase)) || phases[0];
  const { days, loading: listLoading } = useDayList(customerReady && active ? active.days.map((d) => d.slug) : null);
  const loading = indexLoading || !customerReady;
  const phaseLoading = Boolean(active) && listLoading;
  const totalVocab = index.reduce((n, d) => n + (d.counts.vocabulary || 0), 0);
  const totalAudio = index.reduce((n, d) => n + (d.counts.listening || 0), 0);

  return (
    <div className="home-dashboard">
      <aside className="home-summary"><div className="hero home-intro"><div className="home-intro-copy">
        <span className="eyebrow">Road to TOEIC 900</span><h1>{t('Choose a lesson to get started')}</h1>


        <div className="stat-row">
          <Stat value={index.length} label={t('lessons')} loading={loading} />
          <Stat value={totalVocab} label={t('words')} loading={loading} />
          <Stat value={totalAudio} label={t('Listening')} loading={loading} />
        </div>
      </div><StudyArt /><RoadArt /></div>

      <EventGreeting />

      </aside>
      <div className="home-catalog">
      {loading ? (
        <LoadingBlock label={t('Loading lessons')}>
          <NavCardSkeleton />
          <NavCardSkeleton />
        </LoadingBlock>
      ) : (
        <div className="stack">
          <div className="home-phase-bar">
          <div className="home-phases" role="group" aria-label={t('Study phases')}>
            {phases.map((group) => (
              <button
                key={group.phase}
                type="button"
                className={`home-phase ${active?.phase === group.phase ? 'is-active' : ''}`}
                aria-pressed={active?.phase === group.phase}
                onClick={() => { setSelectedPhase(group.phase); setLastPhase(group.phase); }}
              >
                <b>{t('Phase {0}', [group.phase])}</b>
                <span className="caption">
                  {group.days.length === 1
                    ? t('Lesson {0}', [group.days[0].no])
                    : t('Lessons {0}–{1}', [group.days[0].no, group.days.at(-1).no])}
                </span>
              </button>
            ))}
          </div>
          <LeaderboardButton />
          </div>

          {phaseLoading ? (
            <LoadingBlock label={t('Loading lessons')}>
              <NavCardSkeleton />
              <NavCardSkeleton />
            </LoadingBlock>
          ) : (
          <div className="lesson-grid">
          {days.map((d) => <DayRow key={d.slug} day={d} />)}

          {/* The "next lesson" card only appears once the lesson count is known: while
              loading it would be numbered 01 and then jump, looking like a bug. */}
          {active && active.phase === latest.phase && (
            <NavCard
              empty
              art={<LessonNumberArt no={Math.max(...index.map((day) => day.no)) + 1} />}
              artLayout="side"
              tone="mint"
              title={t('Next lesson')}
              meta={t('Material not available yet')}
            />
          )}
          </div>
          )}
        </div>
      )}

      </div>
    </div>
  );
}
