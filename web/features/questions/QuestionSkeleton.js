import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

const ANSWERS = 4;

/**
 * A set of questions on its way: title, the question numbers, then one question with its answers.
 * @param {{label?: string}} props - The sentence for screen readers.
 * @returns {JSX.Element} The skeleton.
 */
export function QuestionSkeleton({ label = 'Loading questions' }) {
  return (
    <LoadingBlock label={label}>
      <Skeleton width={90} height={13} />
      <Skeleton width={260} height={24} />
      <Skeleton width={320} height={28} style={{ maxWidth: '100%' }} />
      <div className="card question-skeleton">
        <Skeleton width="80%" height={20} />
        {Array.from({ length: ANSWERS }, (_, index) => (
          <Skeleton key={index} height={44} radius="var(--radius-control)" />
        ))}
      </div>
    </LoadingBlock>
  );
}
