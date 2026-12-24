'use client';

import { useLayoutEffect, useRef } from 'react';

/** Easing shared with the sliding panels; matches --ease-sheet in motion.css. */
const EASING = 'cubic-bezier(0.32, 0.72, 0, 1)';

/**
 * Slides content in when `key` changes, without remounting it (state and audio survive). The first render and
 * "reduce motion" do not animate.
 * @param {object} options - What to move and how.
 * @param {() => Element[]} options.targets - The elements to animate, read after the change is drawn.
 * @param {string|number} options.key - A change of this value starts the slide.
 * @param {number} [options.order] - Position of the content; a smaller one than before slides in from the left.
 * @param {number} options.distance - Start offset in px.
 * @param {number} options.duration - Length in ms.
 * @returns {void}
 */
export function useSlideIn({ targets, key, order = 0, distance, duration }) {
  const previous = useRef({ key, order });

  useLayoutEffect(() => {
    const before = previous.current;
    if (before.key === key) return;
    previous.current = { key, order };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = order < before.order ? -distance : distance;
    const frames = [
      { opacity: 0, transform: `translateX(${from}px)` },
      { opacity: 1, transform: 'none' },
    ];
    targets().forEach((element) => element.animate(frames, { duration, easing: EASING }));
  }, [key]);
}
