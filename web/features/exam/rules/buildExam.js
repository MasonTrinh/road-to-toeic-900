// Builds an exam run from a paper. No React; tested by: npm run test:exam.

// The .js extension is REQUIRED and the path must be relative: `node` also runs
// this file directly from scripts/test-exam.mjs, and Node ESM has no `@/` alias.
import { PARTS, READING_SECONDS_PER_QUESTION, SECTIONS, partSpec, partTitle } from '@road-to-toeic/shared/exam/parts.js';
import { questionGroups } from '../../questions/groups.js';

/**
 * Every question of the paper in order, each carrying what it needs to render
 * without looking its set up again:
 *   - audio: the question's own file (Part 1-2) or the talk's file (Part 3-4)
 *   - graphic: the talk's illustration (Part 3-4, "Look at the graphic")
 *   - passage: the set's passage (Part 6-7)
 *   - choices: A-C for Part 2, A-D for the other Parts
 */
export function formQuestions(form) {
  const out = [];
  for (const set of form?.sets || []) {
    for (const q of set.questions || []) {
      out.push({
        id: q.id,
        no: q.no,
        part: q.part,
        answer: q.answer,
        stem: q.stem ?? null,
        options: q.options ?? null,
        choices: set.choices || (q.options ? Object.keys(q.options).sort() : ['A', 'B', 'C', 'D']),
        image: q.image ?? null,
        audio: q.audio || set.audio || null,
        audioSeconds: q.audio ? q.audioSeconds : set.audioSeconds,
        graphic: set.graphic ?? null,
        graphicTable: set.graphicTable ?? null,
        passage: set.passage ?? null,
        script: q.script || set.script || null,
      });
    }
  }
  return out;
}

/**
 * The audio clips of a section in playing order, each with the first and last
 * question it covers. A Part 3-4 clip covers three questions.
 */
export function tapeOf(questions) {
  return questionGroups(questions).filter((group) => group.src)
    .map(({ src, seconds, from, to }) => ({ src, seconds, from, to }));
}

/** Section time: Listening is exactly the tape length, Reading 45 s per question. */
function sectionSeconds(kind, questions) {
  if (kind === 'listening') return Math.ceil(tapeOf(questions).reduce((n, u) => n + u.seconds, 0));
  return questions.length * READING_SECONDS_PER_QUESTION;
}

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

/** Summary for the paper picker: question count and time, total and per Part. */
export function paperSummary(form) {
  const all = formQuestions(form);
  const parts = PARTS.map((p) => {
    const questions = all.filter((q) => q.part === p.part);
    return { ...p, count: questions.length, seconds: sectionSeconds(p.section, questions) };
  }).filter((p) => p.count > 0);
  return {
    id: form.form,
    no: form.no,
    title: `Test ${form.no}`,
    year: form.year,
    total: all.length,
    seconds: SECTIONS.reduce(
      (n, s) => n + sectionSeconds(s.kind, all.filter((q) => partSpec(q.part)?.section === s.kind)),
      0,
    ),
    parts,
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
