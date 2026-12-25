import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

/** One page of the catalog (PAGE_SIZE in ExamPicker). */
const CARDS = 8;

/**
 * The catalog of tests on its way: same toolbar, grid and card classes as ExamPicker, so nothing moves when it arrives.
 * @returns {JSX.Element} The skeleton.
 */
export function ExamCatalogSkeleton() {
  return (
    <LoadingBlock label="Loading the tests">
      <div className="exam-picker">
        <div className="exam-catalog-toolbar">
          <span className="exam-catalog-search">
            <Skeleton width={70} height={13} style={{ margin: '4px 0 10px' }} />
            <Skeleton height={40} radius="var(--radius-control)" />
          </span>
          <span style={{ width: 150 }}>
            <Skeleton width={36} height={13} style={{ margin: '4px 0 10px' }} />
            <Skeleton height={40} radius="var(--radius-control)" />
          </span>
        </div>
        <Skeleton width={60} height={16} />
        <div className="exam-catalog-grid">
          {Array.from({ length: CARDS }, (_, index) => (
            <div key={index} className="card exam-catalog-card exam-catalog-card-skeleton">
              <Skeleton width="45%" height={22} />
              <Skeleton width="75%" height={14} />
              <Skeleton width="65%" height={14} />
              <Skeleton height={32} radius="var(--radius-control)" style={{ marginTop: 'auto' }} />
            </div>
          ))}
        </div>
      </div>
    </LoadingBlock>
  );
}
