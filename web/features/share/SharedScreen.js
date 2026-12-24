'use client';

import { useMemo } from 'react';
import { ErrorScreen } from '@/shared/ui/templates/ErrorScreen';
import { SharedExam } from './components/SharedExam';
import { SharedPractice } from './components/SharedPractice';
import { shareFromQuery } from './rules/shareLink';

/**
 * What a friend sees behind a share link.
 * @param {{query: string}} props - the part of the address after "?"
 * @returns {JSX.Element} The question, set or test; a 404 for a broken link.
 */
export function SharedScreen({ query }) {
  const share = useMemo(() => shareFromQuery(new URLSearchParams(query)), [query]);
  if (!share) return <ErrorScreen compact kind="404" />;
  // The key starts over when another link is opened in the same tab.
  if (share.kind === 'exam') return <SharedExam key={query} share={share} />;
  return <SharedPractice key={query} share={share} linkKey={query} />;
}
