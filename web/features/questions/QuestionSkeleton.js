import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';

// Sizes in px of what each bar stands for.
const ANSWERS = 4;
const BACK_LINK = { width: 90, height: 13 };
const TITLE = { width: 260, height: 24 };
const QUESTION_NUMBERS = { width: 320, height: 28, style: { maxWidth: '100%' } };
const QUESTION = { width: '80%', height: 20 };
const ANSWER = { height: 44, radius: 'var(--radius-control)' };

/**
 * A set of questions on its way: title, the question numbers, then one question with its answers.
 * @param {{label?: string}} props - The sentence for screen readers.
 * @returns {JSX.Element} The skeleton.
 */
export function QuestionSkeleton({ label = 'Loading questions' }) {
  return (
    <LoadingBlock label={label}>
      <Skeleton {...BACK_LINK} />
      <Skeleton {...TITLE} />
      <Skeleton {...QUESTION_NUMBERS} />
      <div className="card question-skeleton">
        <Skeleton {...QUESTION} />
        {Array.from({ length: ANSWERS }, (_, index) => (
          <Skeleton key={index} {...ANSWER} />
        ))}
      </div>
    </LoadingBlock>
  );
}
