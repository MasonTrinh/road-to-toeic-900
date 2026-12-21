'use client';

import { Badge } from '@/shared/ui/atoms/Badge';

/**
 * "complete / in progress / not started" badge from two numbers.
 * Screens used to repeat this if chain, each picking different tones.
 */
export function CountBadge({ done, total, emptyLabel = 'none yet', startLabel = 'start' }) {
  if (total === 0) return <Badge>{emptyLabel}</Badge>;
  if (done === 0) return <Badge>{startLabel}</Badge>;
  if (done >= total) return <Badge tone="success">complete</Badge>;
  return (
    <Badge tone="brand">
      {done} / {total}
    </Badge>
  );
}
