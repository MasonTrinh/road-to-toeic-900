'use client';

import { useRef } from 'react';
import { useSlidingHighlight } from '@/shared/ui/hooks/useSlidingHighlight';

/**
 * A small tab switcher in a padded track. Arrow keys move between segments.
 * @param {{items: {value: string, label: any}[], value: string, onChange: (value: string) => void, 'aria-label'?: string, className?: string}} props - Segments, selected value, change handler.
 * @returns {JSX.Element} The tab list.
 */
export function SegmentedControl({ items, value, onChange, className = '', ...props }) {
  const root = useRef(null);
  const highlight = useSlidingHighlight(root, '[aria-selected="true"]', value);

  /**
   * Moves selection and focus to the neighbouring (or first/last) segment.
   * @param {KeyboardEvent} event - Key event on a segment.
   * @returns {void}
   */
  const onKeyDown = (event) => {
    const at = items.findIndex((it) => it.value === value);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    let next = step === undefined ? -1 : (at + step + items.length) % items.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    if (next < 0) return;
    event.preventDefault();
    onChange(items[next].value);
    root.current.querySelectorAll('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      role="tablist"
      className={['seg', className].filter(Boolean).join(' ')}
      ref={root}
      onKeyDown={onKeyDown}
      {...props}
    >
      {highlight && <span className="sliding-highlight" aria-hidden="true" style={highlight} />}
      {items.map((it) => (
        <button
          type="button"
          role="tab"
          key={it.value}
          className="seg-item"
          aria-selected={it.value === value}
          tabIndex={it.value === value ? 0 : -1}
          onClick={() => onChange(it.value)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
