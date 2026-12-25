'use client';

// The lesson list of the designs made of tiles. Data and choices come from useLessonList, as in the classic one.

import Link from 'next/link';
import { errorDetails, errorKind } from '@/adapters/errors';
import { useDesign } from '@/features/appearance/DesignProvider';
import { NEO, POP } from '@/features/appearance/designs';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { LeaderboardButton } from '@/features/leaderboard/LeaderboardButton';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { lessonActivities } from '../rules/activities';
import { lessonCountsText } from '../rules/lessonCounts';
import { phaseRangeText } from '../rules/phases';

const WORDS = {
  [NEO]: { title: 'Choose a lesson', how: 'The bubbles fill up as you work through a lesson.' },
  [POP]: { title: 'Pick a lesson', how: 'Work through a lesson and its eggs fill up.' },
};
const COLORS = 5; // of the tiles in the Playful Pop design: `data-color` 0 to 4
const DONE_PERCENT = 100;
const COLUMNS = 4;
/** Cells the big block takes besides its own. */
const EXTRA_CELLS_OF_NEXT = 3;
const SKELETON_TILES = 9;
const TABS_HEIGHT = 58; // px, as .tile-tabs

/**
 * The page: title and Phase tabs, then the board, or what stands for it while loading and after a failure.
 * @param {{list: object}} props - The answer of useLessonList().
 * @returns {JSX.Element} The screen.
 */
export function TileLessonList({ list }) {
  const { title, how } = WORDS[useDesign()];
  const { phases, active, loading, error, reload, totals, choosePhase } = list;
  return (
    <div className="tile-lessons">
      <div className="tile-page-top">
        <div>
          <h1>{title}</h1>
          <p className="tile-lead">
            {loading || error ? (
              how
            ) : (
              <>
                {`${totals.lessons} lessons, ${totals.words} words and ${totals.listening} listening questions. `}
                {how}
              </>
            )}
          </p>
        </div>
        {phases.length > 0 && !loading && (
          <div className="tile-tabs" role="group" aria-label="Study phases">
            {phases.map((group) => (
              <button
                key={group.phase}
                type="button"
                aria-pressed={active.phase === group.phase}
                onClick={() => choosePhase(group.phase)}
              >
                {`Phase ${group.phase}`}
                <small>{phaseRangeText(group)}</small>
              </button>
            ))}
          </div>
        )}
        {loading && <Skeleton className="tile-tabs-skeleton" height={TABS_HEIGHT} />}
      </div>
      {loading ? (
        <BoardSkeleton />
      ) : error ? (
        <ErrorScreen
          compact
          kind={errorKind(error)}
          onRetry={reload}
          details={errorDetails(error, 'GET /app/v1/days')}
        />
      ) : (
        <Board list={list} />
      )}
    </div>
  );
}

/**
 * The blocks of one Phase: the lesson to do next first and big, then the others, then the leaderboard in the room left.
 * @param {{list: object}} props - The answer of useLessonList().
 * @returns {JSX.Element} The board.
 */
function Board({ list: { active, next, nextNumber } }) {
  const isPop = useDesign() === POP;
  const days = active?.days || [];
  const cells = days.length + (next ? EXTRA_CELLS_OF_NEXT : 0) + (nextNumber ? 1 : 0);
  return (
    <div className="tile-board">
      {next && <NextLesson day={next} />}
      {days
        .filter((day) => day !== next)
        .map((day) => (
          <LessonTile key={day.slug} day={day} />
        ))}
      {nextNumber && (
        <div className="tile-box is-empty">
          <span className="tile-number">{nextNumber}</span>
          <h2>Next lesson</h2>
          <small>Material not available yet</small>
        </div>
      )}
      <LeaderboardButton
        renderTrigger={(onOpen) => (
          <button
            type="button"
            className="tile-box tile-leader"
            data-span={COLUMNS - (cells % COLUMNS)}
            data-fits={cells % 2 === 1 || undefined}
            onClick={onOpen}
          >
            <strong>Leaderboard</strong>
            <small>See how much work you have put in next to other learners.</small>
            {isPop ? (
              <ChickScene pose="trophy" />
            ) : (
              <span className="tile-rank-bars" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            )}
          </button>
        )}
      />
    </div>
  );
}

/**
 * The one big block: where to go on.
 * @param {{day: object}} props - One item of the lesson list.
 * @returns {JSX.Element} The block.
 */
function NextLesson({ day }) {
  const percent = usePercentOf(day);
  return (
    <Link href={`/day/${day.slug}`} className="tile-box tile-next" prefetch>
      <span className="tile-number" aria-hidden="true">
        {day.no}
      </span>
      <div>
        <h2>
          <LessonName day={day} />
        </h2>
        <small>{lessonCountsText(day)}</small>
        <Bubbles day={day} percent={percent} />
        <span className="tile-button">{percent > 0 ? 'Continue' : 'Start here'}</span>
      </div>
      <ChickScene pose="climb" />
    </Link>
  );
}

/**
 * One lesson.
 * @param {{day: object}} props - One item of the lesson list.
 * @returns {JSX.Element} The block, green when the lesson is done.
 */
function LessonTile({ day }) {
  const percent = usePercentOf(day);
  return (
    <Link
      href={`/day/${day.slug}`}
      className={`tile-box ${percent >= DONE_PERCENT ? 'is-done' : ''}`}
      data-color={day.no % COLORS}
      prefetch
    >
      <span className="tile-number" aria-hidden="true">
        {day.no}
      </span>
      <h2>
        <LessonName day={day} />
      </h2>
      <small>{lessonCountsText(day)}</small>
      <Bubbles day={day} percent={percent} />
    </Link>
  );
}

/**
 * The lesson's name; its number is drawn beside it, so only a screen reader gets it here.
 * @param {{day: {title: string, subtitle: string}}} props - One item of the lesson list.
 * @returns {JSX.Element} The words.
 */
function LessonName({ day }) {
  return (
    <>
      <span className="visually-hidden">{`${day.title}: `}</span>
      {day.subtitle}
    </>
  );
}

/**
 * How far the learner is, as answer bubbles: as many as the lesson has activities, filled from the left. The list knows
 * one percent per lesson, not which activity is done, so a bubble does not stand for a given activity.
 * @param {{day: object, percent: number}} props - `percent` 0 to 100.
 * @returns {JSX.Element} The bubbles.
 */
function Bubbles({ day, percent }) {
  const count = lessonActivities(day).length;
  const filled = (percent / DONE_PERCENT) * count;
  return (
    <span className="tile-bubbles" role="img" aria-label={`${Math.round(percent)}% done`}>
      {Array.from({ length: count }, (_, index) => (
        <i key={index} style={{ '--share': Math.max(0, Math.min(1, filled - index)) }} />
      ))}
    </span>
  );
}

/**
 * Percent done the lesson saved the last time it was open.
 * @param {{slug: string}} day - One item of the lesson list.
 * @returns {number} 0 to 100; 0 for a lesson never opened.
 */
function usePercentOf(day) {
  return useCustomer().dayPercent[day.slug] || 0;
}

/**
 * The board on its way, with the sizes of the real one.
 * @returns {JSX.Element} The skeleton.
 */
function BoardSkeleton() {
  return (
    <LoadingBlock label="Loading lessons">
      <div className="tile-board">
        <Skeleton className="tile-next" height="auto" />
        {Array.from({ length: SKELETON_TILES }, (_, index) => (
          <Skeleton key={index} height="auto" />
        ))}
      </div>
    </LoadingBlock>
  );
}
