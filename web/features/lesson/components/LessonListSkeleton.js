import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

/** Lessons in one Phase: the wide card to do next, then the others. */
const OTHER_CARDS = 9;

/**
 * The lesson list on its way: the Phase tabs and one Phase of cards, with the classes of the real ones (DayRow).
 * @returns {JSX.Element} The skeleton.
 */
export function LessonListSkeleton() {
  return (
    <LoadingBlock label="Loading lessons">
      <div className="home-phase-bar">
        <div className="home-phases">
          {[1, 2, 3].map((phase) => (
            <Skeleton key={phase} width={150} height={48} radius="var(--radius-control)" />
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

function CardSkeleton({ isNext = false }) {
  return (
    <div className={`nav-card nav-illustrated nav-art-side nav-card-skeleton lesson-card ${isNext ? 'is-next' : ''}`}>
      <span className="nav-card-art">
        <Skeleton height="100%" radius={14} />
      </span>
      <span className="body">
        <Skeleton width="65%" height={18} />
        <Skeleton width="90%" height={13} />
      </span>
    </div>
  );
}
