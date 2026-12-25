'use client';

// The TAPE of the Listening section: audio clips in test order, played back to back.
//
// The tape is independent of the question on screen. The test taker may go back to change an answer (the answer
// sheet is on the desk) but the tape keeps running, no pause, no replay. When a clip ends the screen jumps to the
// first question of the next one, as everyone turns to 8 on hearing "Number 8". The end of the tape is the end of
// the Listening section.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { tapeOf } from '@road-to-toeic/shared/exam/paper.js';

/**
 * @param section        the running section
 * @param sectionIndex   its index in the paper (the tape starts over when it changes)
 * @param firstQuestion  the flat index of this section's first question
 * @param goTo           moves the screen to a flat question index
 * @param onEnd          called when the last clip has ended
 * @returns `{ clip, ended }`: the clip playing now ({ src, key }, or null in Reading) and the callback for when it ends
 */
export function useTape(section, sectionIndex, firstQuestion, goTo, onEnd) {
  const tape = useMemo(() => (section.kind === 'listening' ? tapeOf(section.questions) : []), [section]);
  const [position, setPosition] = useState(0);
  useEffect(() => setPosition(0), [sectionIndex]);

  const ended = useCallback(() => {
    const next = position + 1;
    if (next >= tape.length) return onEnd();
    setPosition(next);
    goTo(firstQuestion + tape[next].from);
  }, [position, tape, firstQuestion, goTo, onEnd]);

  const clip = tape[position] ? { src: tape[position].src, key: `${sectionIndex}-${position}` } : null;
  return { clip, ended };
}
