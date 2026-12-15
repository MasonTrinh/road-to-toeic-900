'use client';

import { useTranslation } from '@/features/language/LanguageProvider';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * A dialog over the page. It does not know what is inside.
 *
 * Wide screens: centered. Narrow screens: slides up from the bottom like a sheet,
 * since the thumb is down there and the close button must be within reach.
 */
export function Modal({ open, onClose, title, children }) {
  const t = useTranslation();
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

  if (!open) return null;

  // Portal into <body>: rendered from the top bar (a stacking context), the dialog
  // would be covered by the left drawer.
  return createPortal(
    <div className="modal-scrim" onClick={onClose}>
      {/* A click inside the dialog is not a click outside. */}
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={t(title)}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <strong>{t(title)}</strong>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('Close')}>
            ✕
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
