'use client';

import { Suspense } from 'react';
import { VocabularyBookScreen } from '@/features/vocabulary/VocabularyBookScreen';
import { VocabTableSkeleton } from '@/features/vocabulary/components/VocabTableSkeleton';

// useSearchParams (the selected tab lives in ?source=) needs a Suspense boundary.
export default function Page() {
  return (
    <Suspense fallback={<VocabTableSkeleton rows={6} />}>
      <VocabularyBookScreen />
    </Suspense>
  );
}
