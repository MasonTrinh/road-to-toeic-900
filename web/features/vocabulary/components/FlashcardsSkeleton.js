import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

/**
 * The flashcards screen on its way: header with its bar, one card, two buttons.
 * @returns {JSX.Element} The skeleton.
 */
export function FlashcardsSkeleton() {
  return (
    <LoadingBlock label="Loading flashcards">
      <div className="page-head">
        <Skeleton width={90} height={13} />
        <Skeleton width={180} height={34} style={{ margin: 'var(--space-3) 0' }} />
        <Skeleton width="42%" height={15} />
        <Skeleton height={10} radius="var(--radius-full)" style={{ marginTop: 'var(--space-5)' }} />
      </div>
      <Skeleton height={344} radius={20} style={{ maxWidth: 624, margin: '0 auto' }} />
      <div className="row" style={{ justifyContent: 'center' }}>
        <Skeleton width={120} height={40} radius="var(--radius-control)" />
        <Skeleton width={120} height={40} radius="var(--radius-control)" />
      </div>
    </LoadingBlock>
  );
}
