'use client';

import { useTranslation } from '@/features/language/LanguageProvider';

import { Skeleton } from '@/shared/ui/atoms/Skeleton';

/**
 * Loading area: a skeleton for sighted users, a sentence for screen readers.
 *
 * `role="status"` + `aria-busy` tell screen reader users the page is waiting; a
 * skeleton is purely visual and silent to them.
 */
export function LoadingBlock({ label, children }) {
  const t = useTranslation();
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="stack">
      <span className="visually-hidden">{t(label)}</span>
      {children}
    </div>
  );
}
