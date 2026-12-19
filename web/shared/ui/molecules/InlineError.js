'use client';

// A failure inside a screen whose other parts still work (a list, a board, a card). For a screen whose whole
// content failed, use ErrorScreen. `kind` comes from errorKind() (web/adapters/errors.js).

import { useTranslation } from '@/features/language/LanguageProvider';
import { errorCopyOf } from '@/shared/lib/text/errorCopy';
import { Button } from '@/shared/ui/atoms/Button';

/**
 * @param {string} what What could not be done, e.g. "Could not load the words."
 * @param {'404'|'offline'|'server'|'signedout'|'slow'|'crash'} kind
 * @param {() => void} [onRetry] Adds a "Try again" button.
 */
export function InlineError({ what, kind = 'crash', onRetry, className = '' }) {
  const t = useTranslation();
  return (
    <div className={`inline-error ${className}`} role="alert">
      <div>
        <strong>{t(what)}</strong>
        <span>{t(errorCopyOf(kind).short)}</span>
      </div>
      {onRetry ? <Button size="sm" variant="primary" onClick={onRetry}>Try again</Button> : null}
    </div>
  );
}
