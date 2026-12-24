// Exam room rules. No React, no fetch. Has its own test:
//   npm run test:exam
//
// A test in the exam room is ONE complete TOEIC Listening & Reading test: 200 questions,
// 7 Parts, taken as is from one form (content/exam/<form>.json). No questions drawn from
// lesson exercises and no mixing of two forms, so tests share no questions. Practice by Part (features/practice)
// draws from these tests, so a learner may have met some questions before.

import { PART_NUMBERS, TOEIC_PARTS, TOEIC_SECTIONS, getPart } from '../../../shared/constants/toeic/index.js';

/**
 * The real test structure, from shared/constants/toeic (the only source of "what Part n is").
 * Reduced form for the exam room: Part number, section, name and question count.
 */
export const PARTS = PART_NUMBERS.map((n) => ({
  part: n,
  section: TOEIC_PARTS[n].section,
  label: TOEIC_PARTS[n].label,
  questions: TOEIC_PARTS[n].questions,
}));

export const SECTIONS = Object.values(TOEIC_SECTIONS).map((x) => ({ kind: x.key, label: x.label }));

export const partSpec = (part) => (getPart(part) ? PARTS.find((p) => p.part === part) : null);

/** "Part 3 — Conversations" */
export const partTitle = (part) => `Part ${part} — ${partSpec(part)?.label ?? ''}`;

/**
 * Reading time follows the real test: 75 minutes for 100 questions, so 45 seconds per
 * question. A single Reading Part keeps that ratio.
 *
 * Listening has NO time constant: it lasts exactly as long as its tape (total length of the
 * audio files, measured when the audio is generated), like the real test: tape ends, time is up.
 */
export const READING_SECONDS_PER_QUESTION = 45;

/** Is the test usable: it has questions and every one has an answer. */
export function isCompleteForm(form) {
  const questions = (form?.sets || []).flatMap((s) => s.questions || []);
  return questions.length > 0 && questions.every((q) => q.answer);
}
