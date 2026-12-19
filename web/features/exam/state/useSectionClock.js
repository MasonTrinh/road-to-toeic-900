'use client';

// The clock of the running SECTION. It counts from a real timestamp, not by decrementing each second:
// hidden tabs throttle setInterval, which would give the test taker extra time.
//
// Listening: the clock is DISPLAY ONLY. It is exactly as long as the tape, but each clip takes a moment to
// load, so over about 50 clips the clock hits 0 before the tape ends and would cut off the last question's
// pause. The tape decides when Listening ends (useTape). Reading: time up means `onTimeUp`.

import { useEffect, useState } from 'react';

/**
 * @param sections   the paper's sections ({ kind, seconds, … })
 * @param sectionIndex the running section; the clock restarts only when THIS changes, not on every question,
 *                   or each "Next" click would reset it
 * @param finished   ref that is true once the test is submitted: then the clock stops
 * @param onTimeUp   called when a Reading section runs out
 * @returns seconds left in the section
 */
export function useSectionClock(sections, sectionIndex, finished, onTimeUp) {
  const [left, setLeft] = useState(sections[0].seconds);

  useEffect(() => {
    if (finished.current) return undefined;
    const current = sections[sectionIndex];
    const end = Date.now() + current.seconds * 1000;
    const timer = setInterval(() => {
      const remain = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(remain);
      if (remain === 0) {
        clearInterval(timer);
        if (current.kind !== 'listening') onTimeUp();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [sectionIndex, sections, finished, onTimeUp]);

  return left;
}
