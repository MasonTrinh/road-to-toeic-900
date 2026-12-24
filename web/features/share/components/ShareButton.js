'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/atoms/Button';
import { Icon } from '@/shared/ui/atoms/Icon';
import { roomContentOf } from '../rules/shareLink';
import { ShareDialog } from './ShareDialog';

const ICON_SIZE = 16;

/**
 * The button under the chicken that opens the share sheet.
 * @param {{share: ?object, bubble: {text: ?string, situation?: string, picture?: object}, label?: string,
 *   roomId?: string, hideBoard?: boolean, onOpenChange?: (isOpen: boolean) => void}} props - `share` from rules/practiceShare.js; `bubble` is
 *   what the chicken says there; `roomId` in a room, so no second room is made; `hideBoard` while another room
 *   is being played; `onOpenChange` lets the screen wait, e.g. with moving on by itself
 * @returns {?JSX.Element} null when the chicken says nothing or a friend could not be given the same questions
 */
export function ShareButton({ share, bubble, label = 'Share', roomId, hideBoard, onOpenChange }) {
  const [isOpen, setIsOpen] = useState(false);
  if (!bubble.text || !roomContentOf(share)) return null;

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
      {isOpen && (
        <ShareDialog share={share} bubble={bubble} roomId={roomId} hideBoard={hideBoard} onClose={() => show(false)} />
      )}
    </>
  );
}
