import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

// Sizes in px of what each bar stands for.
const BACK_LINK = { width: 90, height: 13 };
const TITLE = { width: 180, height: 34, style: { margin: 'var(--space-3) 0' } };
const SUBTITLE = { width: '42%', height: 15 };
const PROGRESS = { height: 10, radius: 'var(--radius-full)', style: { marginTop: 'var(--space-5)' } };
const CARD = { height: 344, radius: 20, style: { maxWidth: 624, margin: '0 auto' } };
const BUTTON = { width: 120, height: 40, radius: 'var(--radius-control)' };

/**
 * The flashcards screen on its way: header with its bar, one card, two buttons.
 * @returns {JSX.Element} The skeleton.
 */
export function FlashcardsSkeleton() {
  return (
    <LoadingBlock label="Loading flashcards">
      <div className="page-head">
        <Skeleton {...BACK_LINK} />
        <Skeleton {...TITLE} />
        <Skeleton {...SUBTITLE} />
        <Skeleton {...PROGRESS} />
      </div>
      <Skeleton {...CARD} />
      <div className="row" style={{ justifyContent: 'center' }}>
        <Skeleton {...BUTTON} />
        <Skeleton {...BUTTON} />
      </div>
    </LoadingBlock>
  );
}
