'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { useSheetDrag } from '@/shared/ui/hooks/useSheetDrag';

/**
 * A dialog over the page. It does not know what is inside.
 *
 * Wide screens: centered. Narrow screens: slides up from the bottom like a sheet,
 * since the thumb is down there and the close button must be within reach.
 *
 * @param {{open: boolean, onClose: () => void, title: string, perch?: JSX.Element, children: JSX.Element}} props - `perch`
 *   stands on the top edge, a ChickSays with place="right".
 * @returns {JSX.Element|null} The dialog, or null when it is closed.
 */
export function Modal({ open, onClose, title, perch, children }) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  // What was last on screen: the caller often clears its data in the same click that closes the dialog.
  const shown = useRef({ title, perch, children });
  if (open) shown.current = { title, perch, children };
  const drag = useSheetDrag(onClose);
  const panel = useRef(null);

  // Reopened while still sliding out: the same panel is reused and must forget the last pull.
  useEffect(() => {
    if (open) panel.current?.style.removeProperty('--drag');
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);

    // Lock background scroll: a page moving behind a dialog is disorienting.
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!mounted) return null;

  // Portal into <body>: rendered from the top bar (a stacking context), the dialog
  // would be covered by the left drawer.
  return createPortal(
    <div
      className={open ? 'modal-scrim' : 'modal-scrim is-closing'}
      onClick={onClose}
      onAnimationEnd={(e) => !open && e.target === e.currentTarget && setMounted(false)}
    >
      {/* A click inside the dialog is not a click outside. */}
      <div
        className="modal"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={shown.current.title}
        onClick={(e) => e.stopPropagation()}
      >
        {shown.current.perch && <div className="chick-perch">{shown.current.perch}</div>}
        <header className="modal-head" {...drag}>
          <strong>{shown.current.title}</strong>
          <IconButton onClick={onClose} aria-label="Close">
            ✕
          </IconButton>
        </header>
        <div className="modal-body">{shown.current.children}</div>
      </div>
    </div>,
    document.body,
  );
}
