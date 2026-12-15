'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { NavCardSkeleton } from '@/shared/ui/molecules/NavCardSkeleton';

/**
 * Placeholder for a lesson screen: eyebrow, title, progress bar, then a few content
 * blocks. Not pixel-exact for every screen, but the order and spacing match, so the
 * eye does not have to search again when content arrives.
 */
export function LessonSkeleton({ blocks = 4 }) {
  const t = useTranslation();
  return (
    <LoadingBlock label={t('Loading lesson content')}>
      <div className="page-head">
        <Skeleton width={90} height={13} />
        <Skeleton width="60%" height={34} style={{ margin: 'var(--space-3) 0' }} />
        <Skeleton width="42%" height={15} />
        <Skeleton height={10} radius="var(--radius-full)" style={{ marginTop: 'var(--space-5)' }} />
      </div>

      <div className="stack">
        {Array.from({ length: blocks }, (_, i) => (
          <NavCardSkeleton key={i} />
        ))}
      </div>
    </LoadingBlock>
  );
}
