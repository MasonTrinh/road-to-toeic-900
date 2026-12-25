'use client';

import Link from 'next/link';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Breadcrumbs } from '@/shared/ui/molecules/Breadcrumbs';
import { nextActivity } from '../rules/overview';
import { DONE_PERCENT } from './LessonTileParts';

const WHOLE = 100; // the drawing of the wires is 100 by 100, stretched over the gap
const HUB_SHARE = 26; // of that height, where the wires leave the lesson; the box is always taller

/**
 * The page of one lesson in the Whiteboard design, a mind map: the lesson, with a wire to each activity.
 * @param {{day: object, activities: object[], percent: number, ready: boolean}} props - `activities` from
 *   overviewActivities(); `ready` false while the saved progress is being read.
 * @returns {JSX.Element} The screen.
 */
export function BoardDayOverview({ day, activities, percent, ready }) {
  const next = ready ? nextActivity(activities) : activities[0];
  return (
    <div className="wb-day">
      <Breadcrumbs items={[{ label: 'Lessons', href: '/lessons' }, { label: `Lesson ${day.no}` }]} />
      <div className="wb-map">
        <header className="wb-hub">
          <span className="wb-number" aria-hidden="true">
            {day.no}
          </span>
          <h1>
            <span className="visually-hidden">{`${day.title}: `}</span>
            {day.subtitle}
          </h1>
          <p>Work in order: start with theory, finish with listening.</p>
          <Progress percent={percent} label="Progress" />
        </header>
        <Wires count={activities.length} />
        <div className="wb-leaves">
          {activities.map((activity) => (
            <Leaf key={activity.key} activity={activity} isNext={activity === next} ready={ready} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * The wires from the lesson to its activities. Nothing is measured, so the server draws them too: the activities are
 * equally high, and the drawing is stretched over the room between the two sides.
 * @param {{count: number}} props - How many activities there are.
 * @returns {JSX.Element} The drawing; the arrow heads belong to the activities.
 */
function Wires({ count }) {
  return (
    <svg className="wb-wires" viewBox={`0 0 ${WHOLE} ${WHOLE}`} preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const share = (index + 0.5) / count; // clean-code-ok: the middle of its row
        const from = (WHOLE - HUB_SHARE) / 2 + share * HUB_SHARE;
        const half = WHOLE / 2;
        return <path key={index} d={`M0 ${from}C${half} ${from} ${half} ${share * WHOLE} ${WHOLE} ${share * WHOLE}`} />;
      })}
    </svg>
  );
}

/**
 * One activity.
 * @param {{activity: object, isNext: boolean, ready: boolean}} props - One item of overviewActivities().
 * @returns {JSX.Element} The box, filled when it is next and hatched when it is done.
 */
function Leaf({ activity: { key, href, pose, title, meta, done, total }, isNext, ready }) {
  const percent = ready && total ? Math.round((done / total) * DONE_PERCENT) : 0;
  const isDone = percent === DONE_PERCENT;
  return (
    <Link
      href={href}
      className={`wb-leaf ${isNext ? 'is-next' : ''} ${isDone ? 'is-done' : ''}`}
      data-work={key}
      prefetch
    >
      <ChickScene pose={pose} />
      <span>
        <b>{title}</b>
        <small>{meta}</small>
        {percent > 0 && <small className="wb-note">{isDone ? 'Done' : `${percent}% done`}</small>}
      </span>
      {isNext && <span className="tile-button">{percent > 0 ? 'Continue' : 'Start here'}</span>}
    </Link>
  );
}
