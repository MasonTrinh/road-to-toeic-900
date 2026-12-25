'use client';

import Link from 'next/link';
import { useDesign } from '@/features/appearance/DesignProvider';
import { POP } from '@/features/appearance/designs';
import { ChickScene } from '@/shared/ui/atoms/ChickScene';
import { Progress } from '@/shared/ui/atoms/Progress';
import { Breadcrumbs } from '@/shared/ui/molecules/Breadcrumbs';
import { nextActivity } from '../rules/overview';

const COLORS = 5; // as in TileLessonList
const COLUMNS = 3;
const LONGEST_SENTENCE = 90; // characters that fit in three lines of a preview
const PREVIEW_WORDS = 6;
const BLANK = /_{3,}|-{3,}/;
const WAVE = [30, 62, 95, 48, 78, 36, 100, 66, 42, 84, 55, 28, 72, 46, 90, 34]; // heights in percent
const DONE_PERCENT = 100;

/**
 * The page of one lesson in the designs made of tiles: a big number, then one tile per activity. Neobrutalism shows a
 * piece of what is inside, Playful Pop the chicken doing it.
 * @param {{day: object, activities: object[], percent: number, ready: boolean}} props - `activities` from
 *   overviewActivities(); `ready` false while the saved progress is being read.
 * @returns {JSX.Element} The screen.
 */
export function TileDayOverview({ day, activities, percent, ready }) {
  const next = ready ? nextActivity(activities) : activities[0];
  const cells = activities.length + (next ? 1 : 0);
  return (
    <div className="tile-day">
      <Breadcrumbs items={[{ label: 'Lessons', href: '/lessons' }, { label: `Lesson ${day.no}` }]} />
      <header className="tile-day-top" data-color={day.no % COLORS}>
        <span className="tile-number" aria-hidden="true">
          {day.no}
        </span>
        <div>
          <h1>
            <span className="visually-hidden">{`${day.title}: `}</span>
            {day.subtitle}
          </h1>
          <p>Work in order: start with theory, finish with listening.</p>
          <Progress percent={percent} label="Progress" />
        </div>
      </header>
      <div className="tile-activities">
        {activities.map((activity, index) => {
          const isLast = index === activities.length - 1;
          return (
            <ActivityBlock
              key={activity.key}
              activity={activity}
              day={day}
              isNext={activity === next}
              ready={ready}
              span={isLast ? 1 + ((COLUMNS - (cells % COLUMNS)) % COLUMNS) : 1}
              fills={isLast && cells % 2 === 1}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * One activity.
 * @param {{activity: object, day: object, isNext: boolean, ready: boolean, span: number, fills: boolean}} props -
 *   `span`: columns it takes on a wide screen; `fills`: it takes the whole row where there are two columns.
 * @returns {JSX.Element} The block, green when the activity is done.
 */
function ActivityBlock({ activity: { key, href, pose, title, meta, done, total }, day, isNext, ready, span, fills }) {
  const isPop = useDesign() === POP;
  const percent = ready && total ? Math.round((done / total) * DONE_PERCENT) : 0;
  const isDone = percent === DONE_PERCENT;
  return (
    <Link
      href={href}
      className={`tile-box tile-activity ${isNext ? 'is-next' : ''} ${isDone ? 'is-done' : ''}`}
      data-work={key}
      data-span={span}
      data-fills={fills || undefined}
      prefetch
    >
      {!isPop && (
        <span className="tile-peek" aria-hidden="true">
          <Peek activityKey={key} day={day} />
        </span>
      )}
      <h2>{title}</h2>
      <small>{meta}</small>
      {isNext ? (
        <span className="tile-button">{percent > 0 ? 'Continue' : 'Start here'}</span>
      ) : (
        percent > 0 && <b className="tile-done-note">{isDone ? 'Done' : `${percent}% done`}</b>
      )}
      {isPop && <ChickScene pose={pose} />}
    </Link>
  );
}

/**
 * A piece of the real content behind an activity: its first formula, word or sentence.
 * @param {{activityKey: string, day: object}} props - The activity and the lesson.
 * @returns {JSX.Element | null} The drawing.
 */
function Peek({ activityKey, day }) {
  switch (activityKey) {
    case 'theory':
      return (
        <span className="tile-peek-text">
          {day.grammar[0]?.formula || day.grammar[0]?.name || day.theory[0]?.title}
        </span>
      );
    case 'cards':
      return <span className="tile-peek-card">{day.vocabulary[0]?.word}</span>;
    case 'game':
      return (
        <span className="tile-peek-blocks">
          <i />
          <i />
          <i />
          <i />
        </span>
      );
    case 'exercises':
      return <span className="tile-peek-text">{firstShortSentence(day) || day.exercises[0]?.title}</span>;
    case 'listen':
      return (
        <span className="tile-peek-wave">
          {WAVE.map((height, index) => (
            <i key={index} style={{ height: `${height}%` }} />
          ))}
        </span>
      );
    case 'vocab':
      return (
        <span className="tile-peek-words">
          {day.vocabulary.slice(1, 1 + PREVIEW_WORDS).map(({ id, word }) => (
            <span key={id}>{word}</span>
          ))}
        </span>
      );
    default:
      return null;
  }
}

/**
 * The first question with a blank that is short enough for a preview.
 * @param {object} day - The lesson.
 * @returns {string} The sentence, or '' when there is none.
 */
function firstShortSentence(day) {
  const sentences = day.exercises.flatMap(({ questions }) => questions).map(({ text }) => text || '');
  return sentences.find((text) => BLANK.test(text) && text.length < LONGEST_SENTENCE) || '';
}
