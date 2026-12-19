// Dictation grading, WORD by WORD. Pure functions; the screen just asks.
//
// Why word by word, not the whole line: one wrong letter answered with a bare
// "wrong" teaches nothing. The learner needs to know WHERE it is wrong.
//
// And why the answer is revealed GRADUALLY: showing it all removes the chance to
// work it out by ear. Each check opens just one more word, the first wrong one.
// Type it right, check again, and the next one opens. No need to give up the line.

// The .js extension is REQUIRED: scripts/test-dictation.mjs runs this file with
// plain `node`, and Node ESM does not guess extensions like webpack does.
import { CHOICES } from './listeningRules.js';

/** Trim punctuation at both ends and normalise apostrophes: "keyboard." equals "keyboard". */
const clean = (w) =>
  w
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');

const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean);

/** Mask a word with asterisks, keeping its length visible. */
const mask = (w) => '*'.repeat(w.length);

/**
 * Grade one line.
 *
 * Returns:
 *   status  'empty' nothing typed (or no answer) | 'correct' whole line | 'wrong'
 *   typed   each typed word with an ok flag, to underline wrong words in the box
 *   reveal  the answer so far: correct words + the first wrong one in clear,
 *           the rest masked
 *   firstWrong  index of the first wrong word, -1 if none
 */
export function checkLine(typed, answer) {
  const got = words(typed);
  const want = words(answer);

  if (!want.length) return { status: 'empty', typed: [], reveal: [], firstWrong: -1 };
  if (!got.length) return { status: 'empty', typed: [], reveal: [], firstWrong: -1 };

  const marked = got.map((w, i) => ({ text: w, ok: clean(w) === clean(want[i] || '') }));

  // Missing words are wrong too, not only typos: 3 of 5 words right is not done.
  let firstWrong = marked.findIndex((w) => !w.ok);
  if (firstWrong === -1 && got.length < want.length) firstWrong = got.length;
  if (firstWrong === -1 && got.length > want.length) firstWrong = want.length;

  const correct = firstWrong === -1;

  const reveal = want.map((w, i) => ({
    text: correct || i <= firstWrong ? w : mask(w),
    shown: correct || i <= firstWrong,
  }));

  return { status: correct ? 'correct' : 'wrong', typed: marked, reveal, firstWrong };
}

/** The full answer of a line, for the "give up" button. */
export const fullLine = (answer) => words(answer).map((w) => ({ text: w, shown: true }));

/**
 * The dictation answer IS the transcript: you write down what you hear, not fill
 * in blanks.
 *
 * Transcripts come in these forms, all reduced to one string:
 *   string       picture-description dictation
 *   {A,B,C,D}    multiple choice, the audio reads all four options
 *   {Q,A,B,C}    Part 2: the question, then three options (the question is typed too)
 *
 * A leading "Unit 3." is dropped: it is the item number read in the audio, nobody
 * types it, and keeping it would fail an otherwise correct line. "(A)", "(B)" are
 * NOT inserted either: option labels are not English to be transcribed.
 */
export function spokenText(transcript) {
  if (!transcript) return '';
  if (typeof transcript === 'string') return transcript.replace(/^\s*Unit\s*\d+\.?\s*/i, '').trim();
  return ['Q', ...CHOICES]
    .map((key) => transcript[key])
    .filter(Boolean)
    .join(' ')
    .trim();
}

/** Gradable once there is a transcript (e.g. from a whisper run). */
export const canGrade = (item) => Boolean(item.transcript);
