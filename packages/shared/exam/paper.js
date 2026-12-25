// What an exam paper holds: its questions, its times, and its summary for the exam room's list. Shared because the
// API server makes the summaries (the list must not carry questions) and the web builds the run from the same rules.
// No React; tested by: npm run test:exam-summary, npm run test:exam.

import { PARTS, SECTIONS, READING_SECONDS_PER_QUESTION, isCompleteForm, partSpec } from './parts.js';
import { questionGroups } from './questionGroups.js';

const SCHEMA_VERSION = 2;

/**
 * The exam room's list: a summary of every usable paper, by test number (`no`). Papers of an older shape or with a
 * question that has no answer are left out, so one bad document does not break the room.
 * @param {object[]} forms - every `exam/{form}` document
 * @returns {object[]} one paperSummary per usable paper
 */
export function usablePaperSummaries(forms) {
  return forms
    .filter((form) => form?.schemaVersion === SCHEMA_VERSION && isCompleteForm(form))
    .sort((first, second) => first.no - second.no)
    .map(paperSummary);
}

/**
 * One test without its questions: question count and time, total and per Part.
 * @param {object} form - a paper, `exam/{form}`
 * @returns {{id: string, no: number, title: string, year: ?number, total: number, seconds: number, parts: object[]}}
 *   `parts` holds the Parts the paper has, as in PARTS plus `count` and `seconds`
 */
export function paperSummary(form) {
  const all = formQuestions(form);
  const parts = PARTS.map((spec) => {
    const questions = all.filter((question) => question.part === spec.part);
    return { ...spec, count: questions.length, seconds: sectionSeconds(spec.section, questions) };
  }).filter((part) => part.count > 0);
  return {
    id: form.form,
    no: form.no,
    title: `Test ${form.no}`,
    year: form.year,
    total: all.length,
    seconds: SECTIONS.reduce((total, { kind }) => {
      const questions = all.filter((question) => partSpec(question.part)?.section === kind);
      return total + sectionSeconds(kind, questions);
    }, 0),
    parts,
  };
}

/**
 * Every question of the paper in order, each carrying what it needs to render
 * without looking its set up again:
 *   - audio: the question's own file (Part 1-2) or the talk's file (Part 3-4)
 *   - graphic: the talk's illustration (Part 3-4, "Look at the graphic")
 *   - passage: the set's passage (Part 6-7)
 *   - choices: A-C for Part 2, A-D for the other Parts
 * @param {object} form - a paper, `exam/{form}`
 * @returns {object[]} the questions
 */
export function formQuestions(form) {
  const out = [];
  for (const set of form?.sets || []) {
    for (const question of set.questions || []) {
      out.push({
        id: question.id,
        no: question.no,
        part: question.part,
        answer: question.answer,
        stem: question.stem ?? null,
        options: question.options ?? null,
        choices: set.choices || (question.options ? Object.keys(question.options).sort() : ['A', 'B', 'C', 'D']),
        image: question.image ?? null,
        audio: question.audio || set.audio || null,
        audioSeconds: question.audio ? question.audioSeconds : set.audioSeconds,
        graphic: set.graphic ?? null,
        graphicTable: set.graphicTable ?? null,
        passage: set.passage ?? null,
        script: question.script || set.script || null,
      });
    }
  }
  return out;
}

/**
 * The audio clips of a section in playing order, each with the first and last
 * question it covers. A Part 3-4 clip covers three questions.
 * @param {object[]} questions - of one section, from formQuestions
 * @returns {{src: string, seconds: number, from: number, to: number}[]} the clips
 */
export function tapeOf(questions) {
  return questionGroups(questions)
    .filter((group) => group.src)
    .map(({ src, seconds, from, to }) => ({ src, seconds, from, to }));
}

/**
 * Section time: Listening is exactly the tape length, Reading 45 s per question.
 * @param {string} kind - "listening" or "reading"
 * @param {object[]} questions - of that section, from formQuestions
 * @returns {number} seconds
 */
export function sectionSeconds(kind, questions) {
  if (kind === 'listening') return Math.ceil(tapeOf(questions).reduce((total, clip) => total + clip.seconds, 0));
  return questions.length * READING_SECONDS_PER_QUESTION;
}
