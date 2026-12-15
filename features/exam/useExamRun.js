'use client';

// State of ONE exam run in progress.
//
// A full test has TWO SECTIONS, Listening then Reading, with different rules, so
// they do not share one clock:
//   - Listening follows the TAPE: clips play back to back and the test taker does
//     not control the pace. When the tape ends the section ends.
//   - Reading has its own time (45 s per question, 75 minutes for a full test),
//     self-paced. Time up means submit.
//
// Kept out of the screen because this is the easiest part to get wrong: the clock
// must keep running across questions, switch sections itself and not restart on render.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tapeOf } from './buildExam';
import { questionGroups } from '../questions/groups';

/**
 * @param paper  { sections: [{ kind, label, seconds, questions }] }
 * @param onDone called exactly once when the whole test is submitted, with the picks
 *               in question order
 */
export function useExamRun(paper, onDone) {
  // Flat list with each question's section, so the screen needs only one index.
  const flat = useMemo(
    () =>
      paper.sections.flatMap((s, si) =>
        s.questions.map((q) => ({ question: q, sectionIndex: si })),
      ),
    [paper],
  );
  const firstOf = useMemo(() => {
    const out = [];
    let n = 0;
    for (const s of paper.sections) {
      out.push(n);
      n += s.questions.length;
    }
    return out;
  }, [paper]);

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(() => flat.map(() => null));
  const [left, setLeft] = useState(paper.sections[0].seconds);
  const [done, setDone] = useState(false);

  const sectionIndex = flat[index].sectionIndex;
  const section = paper.sections[sectionIndex];
  const last = sectionIndex === paper.sections.length - 1;

  // Keep the latest picks in a ref: the clock effect only re-runs on section
  // change, so it cannot read state from later renders.
  const pickedRef = useRef(picked);
  pickedRef.current = picked;
  const doneRef = useRef(false);

  const submit = useCallback(() => {
    if (doneRef.current) return; // time-up and Submit at the same moment count once
    doneRef.current = true;
    setDone(true);
    onDone(pickedRef.current);
  }, [onDone]);

  /** Go to the next section; on the last one, submit the test. */
  const nextSection = useCallback(() => {
    if (last) return submit();
    setIndex(firstOf[sectionIndex + 1]);
  }, [last, submit, firstOf, sectionIndex]);

  // The TAPE of the Listening section: audio clips in test order, played back to back.
  //
  // The tape is independent of the question on screen. The test taker may go back
  // to change an answer (the answer sheet is on the desk) but the tape keeps
  // running, no pause, no replay. When a clip ends the screen jumps to the first
  // question of the next one, as everyone turns to 8 on hearing "Number 8".
  const tape = useMemo(
    () => (section.kind === 'listening' ? tapeOf(section.questions) : []),
    [section],
  );
  const [tapePos, setTapePos] = useState(0);
  useEffect(() => setTapePos(0), [sectionIndex]);

  const tapeEnded = useCallback(() => {
    const next = tapePos + 1;
    if (next >= tape.length) return nextSection(); // end of tape is end of Listening
    setTapePos(next);
    setIndex(firstOf[sectionIndex] + tape[next].from);
  }, [tapePos, tape, nextSection, firstOf, sectionIndex]);

  // Clock of the running SECTION. It counts from a real timestamp, not by
  // decrementing each second: hidden tabs throttle setInterval, which would give
  // the test taker extra time.
  //
  // Listening: the clock is DISPLAY ONLY. It is exactly as long as the tape, but
  // each clip takes a moment to load, so over about 50 clips the clock hits 0
  // before the tape ends and would cut off the last question's pause. The tape
  // decides when Listening ends (`tapeEnded`).
  useEffect(() => {
    if (doneRef.current) return undefined;
    const current = paper.sections[sectionIndex];
    const end = Date.now() + current.seconds * 1000;
    const t = setInterval(() => {
      const remain = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(remain);
      if (remain === 0) {
        clearInterval(t);
        if (current.kind !== 'listening') nextSection();
      }
    }, 250);
    return () => clearInterval(t);
    // Re-run only on SECTION change, not question change, or every "Next" click
    // would reset the clock.
  }, [sectionIndex, paper.sections, nextSection]);

  const choose = useCallback(
    (letter, at = index) =>
      setPicked((prev) => {
        const next = [...prev];
        next[at] = letter;
        return next;
      }),
    [index],
  );

  /**
   * Go to another question WITHIN the current section.
   *
   * Never jumps to another section. The ETS handbook lists that as a violation:
   * "Referring to, looking through, or working on any test or test section when
   * not authorized to do so".
   *
   * Within a section movement is free, Listening included, as in a real exam: the
   * answer sheet is on the desk, so any bubble of the current section can be
   * changed. What cannot be rewound is the TAPE, not the sheet: the tape runs on
   * its own, and moving between questions neither stops nor replays it.
   *
   * ETS itself advises this for Reading: "if you do not know the answer to a
   * question, come back to it later".
   */
  const go = useCallback(
    (to) => {
      const from = firstOf[sectionIndex];
      const until = from + paper.sections[sectionIndex].questions.length - 1;
      setIndex(Math.min(Math.max(to, from), until));
    },
    [firstOf, sectionIndex, paper.sections],
  );


  const inSection = index - firstOf[sectionIndex];
  const sectionTotal = section.questions.length;
  // The question on screen may be in a different clip from the one playing.
  const groups = useMemo(() => questionGroups(section.questions), [section]);
  const groupIndex = groups.findIndex(({ from, to }) => from <= inSection && inSection <= to);
  const { from, to, questions } = groups[groupIndex];

  return {
    index,
    question: flat[index].question,
    clipQuestions: questions,
    clipStart: firstOf[sectionIndex] + from,
    section,
    /** The clip playing (Listening section), and the callback for when it ends. */
    tape: tape[tapePos] ? { src: tape[tapePos].src, key: `${sectionIndex}-${tapePos}` } : null,
    tapeEnded,
    /** Per-question state within the section, for the question picker. */
    // `no` is the number PRINTED in the test (Part 3 starts at 32), not recounted
    // from 1: the speaker says "Number 32". `at` is the position in the section.
    marks: section.questions.map((q, i) => ({
      no: q.no,
      at: i,
      picked: Boolean(picked[firstOf[sectionIndex] + i]),
      current: i >= from && i <= to,
    })),
    goInSection: (i) => go(firstOf[sectionIndex] + i),
    atSectionStart: from === 0,
    sectionIndex,
    isLastSection: last,
    noInSection: from === to ? from + 1 : `${from + 1}–${to + 1}`,
    sectionTotal,
    atSectionEnd: to === sectionTotal - 1,
    picked,
    answered: picked.filter(Boolean).length,
    total: flat.length,
    left,
    done,
    choose,
    next: () => go(firstOf[sectionIndex] + to + 1),
    prev: () => go(firstOf[sectionIndex] + (groups[groupIndex - 1]?.from ?? 0)),
    nextSection,
    submit,
  };
}

/**
 * "02:34": minutes:seconds, always two digits so the width does not jump.
 * From one hour up it is "1:56:51": a full test is about two hours, and "116:51"
 * needs mental arithmetic.
 */
export function clock(s) {
  const pad = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}
