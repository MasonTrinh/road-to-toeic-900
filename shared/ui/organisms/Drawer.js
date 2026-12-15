'use client';

import { useEffect } from 'react';

/**
 * Left drawer. Only handles OPEN/CLOSE and knows nothing about its content.
 *
 * Wide screens: fixed, pushes content right, fully hidden when collapsed.
 * Narrow screens: overlays content with a scrim; click outside or Esc closes.
 */
export function Drawer({ open, onClose, label, children }) {
  // Esc closes: on narrow screens the drawer covers most of the page, so there must be a way out.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      <div
        className={`drawer-scrim ${open ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`drawer ${open ? 'is-open' : ''}`} aria-label={label} inert={!open} aria-hidden={!open}>
        {children}
      </aside>
    </>
  );
}
