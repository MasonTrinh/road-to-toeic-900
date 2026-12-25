import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

/** Lessons in one Phase: the wide card to do next, then the others. */
const OTHER_CARDS = 9;
const PHASES = [1, 2, 3];

// Sizes in px of what each bar stands for.
const PHASE_TAB = { width: 150, height: 48, radius: 'var(--radius-control)' };
const PICTURE = { height: '100%', radius: 14 };
const TITLE = { width: '65%', height: 18 };
const COUNTS = { width: '90%', height: 13 };

/**
 * The lesson list on its way: the Phase tabs and one Phase of cards, with the classes of the real ones (DayRow).
 * @returns {JSX.Element} The skeleton.
 */
export function LessonListSkeleton() {
  return (
    <LoadingBlock label="Loading lessons">
      <div className="home-phase-bar">
        <div className="home-phases">
          {PHASES.map((phase) => (
            <Skeleton key={phase} {...PHASE_TAB} />
          ))}
        </div>
      </div>
      <div className="lesson-grid">
        <CardSkeleton isNext />
        {Array.from({ length: OTHER_CARDS }, (_, index) => (
          <CardSkeleton key={index} />
        ))}
      </div>
    </LoadingBlock>
  );
}

/**
 * One lesson card on its way.
 * @param {{isNext?: boolean}} props - true for the wide card of the lesson to do next.
 * @returns {JSX.Element} The card.
 */
function CardSkeleton({ isNext = false }) {
  return (
    <div className={`nav-card nav-illustrated nav-art-side nav-card-skeleton lesson-card ${isNext ? 'is-next' : ''}`}>
      <span className="nav-card-art">
        <Skeleton {...PICTURE} />
      </span>
      <span className="body">
        <Skeleton {...TITLE} />
        <Skeleton {...COUNTS} />
      </span>
    </div>
  );
}
