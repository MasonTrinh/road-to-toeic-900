'use client';

import { useRef } from 'react';

/** Widths at which a dialog is a sheet that can be pulled down; matches motion.css. */
const PHONE = '(max-width: 640px)';
/** Pull distance in px past which letting go closes the sheet. */
const CLOSE_AFTER = 80;

/**
 * "Pull the header down to close" for a dialog on a phone. The pull is written to the `--drag` CSS variable of
 * the panel, which its CSS turns into an offset, so the closing motion starts where the finger left it.
 * @param {() => void} onClose - Closes the dialog.
 * @returns {object} Pointer handlers for the dialog header; the header's parent is the panel that moves.
 */
export function useSheetDrag(onClose) {
  const start = useRef(null);

  /**
   * Starts a pull, unless the press is on a button in the header.
   * @param {PointerEvent} event - Press on the header.
   * @returns {void}
   */
  const onPointerDown = (event) => {
    if (!window.matchMedia(PHONE).matches || event.target.closest('button')) return;
    start.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.parentElement.dataset.dragging = 'true';
  };

  /**
   * Moves the panel with the finger, downwards only.
   * @param {PointerEvent} event - Pointer move.
   * @returns {void}
   */
  const onPointerMove = (event) => {
    if (start.current === null) return;
    const pulled = Math.max(0, event.clientY - start.current);
    event.currentTarget.parentElement.style.setProperty('--drag', `${pulled}px`);
  };

  /**
   * Closes after a long pull, otherwise lets the panel spring back.
   * @param {PointerEvent} event - Release or cancel.
   * @returns {void}
   */
  const onPointerUp = (event) => {
    if (start.current === null) return;
    const pulled = event.clientY - start.current;
    const panel = event.currentTarget.parentElement;
    start.current = null;
    delete panel.dataset.dragging;
    if (event.type === 'pointerup' && pulled > CLOSE_AFTER) onClose();
    else panel.style.removeProperty('--drag');
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
