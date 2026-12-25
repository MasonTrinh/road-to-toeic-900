// Builds an exam run from a paper. No React; tested by: npm run test:exam.

// No `@/` imports here: `node` also runs this file directly from scripts/test-exam.mjs, and Node ESM has no such alias.
import { formQuestions, sectionSeconds } from '@road-to-toeic/shared/exam/paper.js';
import { SECTIONS, partSpec, partTitle } from '@road-to-toeic/shared/exam/parts.js';

/**
 * Builds an exam run.
 *
 * `only` = null takes the whole paper: Listening then straight into Reading, as
 * in the real test: two sections, two clocks, no going back to Listening.
 *
 * `only` = a Part number (1-7) practises that Part alone under the same rules:
 * a listening Part follows the tape, a reading Part is timed per question.
 */
export function buildPaper(form, only = null) {
  const all = formQuestions(form);
  if (!all.length) return null;

  const sections = [];
  if (only) {
    const spec = partSpec(only);
    const questions = all.filter((q) => q.part === only);
    if (!spec || !questions.length) return null;
    sections.push({
      kind: spec.section,
      label: partTitle(only),
      seconds: sectionSeconds(spec.section, questions),
      questions,
    });
  } else {
    for (const s of SECTIONS) {
      const questions = all.filter((q) => partSpec(q.part)?.section === s.kind);
      if (!questions.length) continue;
      sections.push({ kind: s.kind, label: s.label, seconds: sectionSeconds(s.kind, questions), questions });
    }
  }

  const total = sections.reduce((n, s) => n + s.questions.length, 0);
  const title = `Test ${form.no}`;
  return {
    id: form.form,
    no: form.no,
    only,
    // Unique per build, even for the same paper: the exam screen uses it as `key`
    // so that a retake really starts over.
    startedAt: new Date().toISOString(),
    label: only ? `${title} · ${partTitle(only)}` : title,
    sections,
    total,
    seconds: sections.reduce((n, s) => n + s.seconds, 0),
  };
}

/**
 * The attempt of a test that was just handed in.
 * @param {object} paper - from buildPaper
 * @param {?string} learner - name of the account
 * @param {(string|null)[]} picked - one per question, in order
 * @returns {object} the attempt with its answers and `correct`
 */
export function finishedAttempt(paper, learner, picked) {
  const attempt = newAttempt(paper, learner);
  attempt.answers = attempt.answers.map((answer, index) => ({ ...answer, picked: picked[index] }));
  attempt.correct = attempt.answers.filter((answer) => answer.picked === answer.answer).length;
  return attempt;
}

/**
 * An attempt to save. It is built at submit time and its id is that ISO time: two
 * devices can hardly collide to the millisecond, so merging them is a union of ids.
 */
export function newAttempt(paper, learner = null) {
  const questions = paper.sections.flatMap((s) => s.questions);
  return {
    id: new Date().toISOString(),
    // Which paper, whole or one Part: needed to retake the same thing and to
    // show "Last attempt" on the matching row of the picker.
    paperId: paper.id,
    only: paper.only ?? null,
    label: paper.label,
    // The name is stored with the attempt, so renaming the account later does
    // not change old results.
    learner,
    total: questions.length,
    sections: paper.sections.map((s) => ({ kind: s.kind, label: s.label, count: s.questions.length })),
    answers: questions.map((q) => ({ id: q.id, no: q.no, part: q.part, answer: q.answer, picked: null })),
  };
}
