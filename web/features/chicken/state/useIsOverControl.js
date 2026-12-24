'use client';

// Watches whether the floating face sits on a button or field of the page, so it can step aside.
import { useEffect, useState } from 'react';
import { overlapsAny } from '../rules/overlap';

const CONTROLS = '.app-shell :is(button, a[href], input, textarea, select, label, [role="button"], [role="slider"])';

/**
 * Checks again after scrolling (inner boxes too), resizing and page changes.
 * @param {{current: ?HTMLElement}} floating - a `position: fixed` element; null while it is not on screen
 * @returns {boolean} false on the server and while it is not on screen.
 */
export function useIsOverControl(floating) {
  const [isOver, setOver] = useState(false);

  useEffect(() => {
    let frame = 0;
    /**
     * Compares where the face stands (ignoring its own tuck) with every control.
     * @returns {void}
     */
    const check = () => {
      frame = 0;
      const face = floating.current;
      if (!face) return;
      // offset* leaves transforms out, so a tucked face is still measured where it would stand.
      const box = {
        left: face.offsetLeft,
        top: face.offsetTop,
        right: face.offsetLeft + face.offsetWidth,
        bottom: face.offsetTop + face.offsetHeight,
      };
      const controls = [...document.querySelectorAll(CONTROLS)].map((control) => control.getBoundingClientRect());
      setOver(overlapsAny(box, controls));
    };
    /**
     * Asks for one check before the next paint.
     * @returns {void}
     */
    const schedule = () => {
      frame = frame || requestAnimationFrame(check);
    };
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      changes.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  });

  return isOver;
}
