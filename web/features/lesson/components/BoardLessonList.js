'use client';

// The lesson list of the Whiteboard design: every Phase at once, each a path of boxes and arrows.

import Link from 'next/link';
import { errorDetails, errorKind } from '@/adapters/errors';
import { useCustomer } from '@/features/customer/CustomerProvider';
import { LeaderboardButton } from '@/features/leaderboard/LeaderboardButton';
import { Button } from '@/shared/ui/atoms/Button';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { lessonCountsText } from '../rules/lessonCounts';
import { nextLesson } from '../rules/nextLesson';
import { LESSONS_PER_PHASE, phaseRangeText } from '../rules/phases';
import { Bubbles, DONE_PERCENT, LessonName, usePercentOf } from './LessonTileParts';

const HOW = 'Follow the arrows. Each box gets coloured in as you finish what is inside.';
const MARKERS = 3; // colours of the Phases, `data-marker` 0 to 2

/**
 * The page: title, then the path, or what stands for it while loading and after a failure. The Phase the learner
 * remembers elsewhere plays no part here, so the lesson to do next is looked for in all of them.
 * @param {{list: object}} props - The answer of useLessonList().
 * @returns {JSX.Element} The screen.
 */
export function BoardLessonList({ list: { phases, loading, error, reload, totals } }) {
  const { dayPercent } = useCustomer();
  const days = phases.flatMap((group) => group.days);
  const next = nextLesson(days, dayPercent);
  const isReady = !loading && !error;
  return (
    <div className="wb-lessons">
      <header className="wb-top">
        <div>
          <h1>Lessons</h1>
          <p>
            {isReady &&
              `${totals.lessons} lessons, ${totals.words} words and ${totals.listening} listening questions. `}
            {HOW}
          </p>
        </div>
        <div className="wb-buttons">
          {isReady && next && days[0] !== next && (
            <Button variant="primary" href={`/day/${next.slug}`}>
              {`Continue with lesson ${next.no}`}
            </Button>
          )}
          <LeaderboardButton renderTrigger={(onOpen) => <Button onClick={onOpen}>Leaderboard</Button>} />
        </div>
      </header>
      {loading ? (
        <PathSkeleton />
      ) : error ? (
        <ErrorScreen
          compact
          kind={errorKind(error)}
          onRetry={reload}
          details={errorDetails(error, 'GET /app/v1/days')}
        />
      ) : (
        phases.map((group, index) => (
          <Phase
            key={group.phase}
            group={group}
            next={next}
            marker={index % MARKERS}
            isLast={group === phases.at(-1)}
          />
        ))
      )}
    </div>
  );
}

/**
 * The lessons of one Phase in a frame.
 * @param {{group: {phase: number, days: object[]}, next: ?object, marker: number, isLast: boolean}} props - `next` is the
 *   lesson to do next, maybe in another Phase; `isLast`: the lesson still to come is shown at the end.
 * @returns {JSX.Element} The frame.
 */
function Phase({ group, next, marker, isLast }) {
  return (
    <section className="wb-frame" data-marker={marker}>
      <h2>
        {`Phase ${group.phase}`} <small>{phaseRangeText(group)}</small>
      </h2>
      <ol className="wb-path">
        {group.days.map((day) => (
          <li key={day.slug}>
            <LessonBox day={day} isNext={day === next} />
          </li>
        ))}
        {isLast && (
          <li>
            <div className="wb-lesson is-empty">
              <span className="wb-number">{group.days.at(-1).no + 1}</span>
              <span className="wb-name">Next lesson</span>
              <small>Material not available yet</small>
            </div>
          </li>
        )}
      </ol>
    </section>
  );
}

/**
 * One lesson.
 * @param {{day: object, isNext: boolean}} props - One item of the lesson list; `isNext` puts the sticker on it.
 * @returns {JSX.Element} The box, filled when it is next and hatched when it is done.
 */
function LessonBox({ day, isNext }) {
  const percent = usePercentOf(day);
  const isDone = percent >= DONE_PERCENT;
  return (
    <Link
      href={`/day/${day.slug}`}
      className={`wb-lesson ${isNext ? 'is-next' : ''} ${isDone ? 'is-done' : ''}`}
      title={lessonCountsText(day)}
      prefetch
    >
      <span className="wb-number" aria-hidden="true">
        {day.no}
      </span>
      <span className="wb-name">
        <LessonName day={day} />
      </span>
      <Bubbles day={day} percent={percent} />
      {isNext && <span className="wb-sticker">{percent > 0 ? 'continue' : 'start here'}</span>}
    </Link>
  );
}

/**
 * The path on its way, with the sizes of the real one.
 * @returns {JSX.Element} The skeleton.
 */
function PathSkeleton() {
  return (
    <LoadingBlock label="Loading lessons">
      <div className="wb-frame">
        <div className="wb-path">
          {Array.from({ length: LESSONS_PER_PHASE }, (_, index) => (
            <Skeleton key={index} height="auto" />
          ))}
        </div>
      </div>
    </LoadingBlock>
  );
}
