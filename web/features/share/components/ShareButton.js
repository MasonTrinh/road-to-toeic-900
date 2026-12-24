'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { SHARE_PATH, shareFromQuery, sharePathOf } from '../rules/shareLink';
import { ShareDialog } from './ShareDialog';

const ICON_SIZE = 16;

/**
 * The button under the chicken that opens the share sheet.
 * @param {{share: object, bubble: {text: ?string, situation?: string, picture?: object}, label?: string,
 *   onOpenChange?: (isOpen: boolean) => void}} props - `share` from rules/practiceShare.js; `bubble` is what the
 *   chicken says there; `onOpenChange` lets the screen wait, e.g. with moving on by itself
 * @returns {?JSX.Element} null when the chicken says nothing or a link could not lead back to the questions
 */
export function ShareButton({ share, bubble, label = 'Share', onOpenChange }) {
  const [isOpen, setIsOpen] = useState(false);
  if (!bubble.text || !canBeLinked(share)) return null;

  /**
   * Opens or closes the sheet.
   * @param {boolean} next - true to open
   * @returns {void}
   */
  function show(next) {
    setIsOpen(next);
    onOpenChange?.(next);
  }

  return (
    <>
      <Button size="sm" className="share-btn" onClick={() => show(true)}>
        <Icon name="share" size={ICON_SIZE} />
        {label}
      </Button>
      {isOpen && <ShareDialog share={share} bubble={bubble} onClose={() => show(false)} />}
    </>
  );
}

/**
 * Whether a friend's page can read this link back.
 * @param {object} share - from rules/practiceShare.js
 * @returns {boolean} false e.g. for a question without a lesson and without a test paper
 */
function canBeLinked(share) {
  return Boolean(shareFromQuery(new URLSearchParams(sharePathOf(share).slice(SHARE_PATH.length))));
}
