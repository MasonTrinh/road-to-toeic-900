'use client';

import { useLayoutEffect, useState } from 'react';

/**
 * Measures the chosen item of a tab row, so one highlight element can slide behind it.
 * @param {{current: HTMLElement|null}} root - The row; it must be `position: relative`.
 * @param {string} selector - Matches the chosen item inside the row.
 * @param {string|number} value - The chosen value; a change moves the highlight.
 * @returns {object|null} Style for the highlight element, or null before the first measure.
 */
export function useSlidingHighlight(root, selector, value) {
  const [box, setBox] = useState(null);

  useLayoutEffect(() => {
    const row = root.current;
    if (!row) return undefined;
    /**
     * Copies the chosen item's place inside the row.
     * @returns {void}
     */
    const measure = () => {
      const chosen = row.querySelector(selector);
      if (!chosen) return setBox(null);
      setBox({
        width: chosen.offsetWidth,
        height: chosen.offsetHeight,
        transform: `translate(${chosen.offsetLeft}px, ${chosen.offsetTop}px)`,
      });
    };
    measure();
    // Web fonts and window size change the item widths after the first paint.
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    row.querySelectorAll('button').forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [root, selector, value]);

  return box;
}
