// The words and numbers of the story picture. No React; tested by: npm run test:share.
// The question itself is never on the picture: it comes from published books and a posted picture cannot be taken back.

import { createLineChooser } from '@road-to-toeic/shared/angryChicken/reactions.js';
import { SWEAR_PATTERNS } from '@road-to-toeic/shared/angryChicken/bannedWords.js';
import { HEAT, STORY_INVITATIONS } from '@road-to-toeic/shared/angryChicken/lines.js';

const PART_NAMES = ['', 'Tả ảnh', 'Hỏi đáp', 'Hội thoại', 'Bài nói', 'Điền từ', 'Điền đoạn văn', 'Đọc hiểu'];
const DEEDS = {
  question: { good: 'vừa làm đúng một câu TOEIC', bad: 'vừa sai một câu TOEIC' },
  set: { good: 'vừa làm xong một bộ TOEIC', bad: 'vừa làm xong một bộ TOEIC' },
  exam: { good: 'vừa thi thử TOEIC', bad: 'vừa thi thử TOEIC' },
};
/** Large faces of the moments whose face on screen is drawn, not a picture. */
const FACE_BY_SITUATION = {
  right: 'smirk',
  setDone: 'smirk',
  examPerfect: 'slowClap',
  examWithMistakes: 'furious',
  streakReading: 'scolding',
  streakListening: 'scolding',
};
const FACE_WITHOUT_PICTURE = 'furious';

/**
 * Whether everything shared went right.
 * @param {object} share - as in shareLink.js; an exam also has `sections: { label, correct, count }[]`
 * @returns {boolean} true for the "good" words and colour
 */
export function isAllRight(share) {
  if (share.kind === 'question') return !share.picked;
  if (share.kind === 'set') return share.results.every(Boolean);
  return share.sections.every(({ correct, count }) => correct === count);
}

/**
 * Everything the story picture shows.
 * @param {{share: object, line: string, faceName: string, name: string}} content - `share.part` is the TOEIC Part or
 *   null; `line` is what the chicken says
 * @returns {{kind: string, isGood: boolean, who: string, line: string, faceName: string, label: string,
 *   invitation: string, results: ?boolean[], sections: ?object[]}} for drawStory
 */
export function storyOf({ share, line, faceName, name }) {
  const isGood = isAllRight(share);
  const outcome = isGood ? 'good' : 'bad';
  const deed = DEEDS[share.kind][outcome];
  return {
    kind: share.kind,
    isGood,
    who: name ? `${name} ${deed}` : deed[0].toUpperCase() + deed.slice(1),
    line,
    faceName,
    label: labelOf(share),
    invitation: STORY_INVITATIONS[share.kind][outcome],
    results: share.results ?? null,
    sections: share.sections ?? null,
  };
}

/**
 * The face of the picture for what the chicken shows on screen.
 * @param {{situation?: string, picture?: ?{name: string}}} bubble - from useAngryChicken().bubbleFor
 * @returns {string} a file of public/brand/chick-stories, in camel case: "onFire"
 */
export function storyFaceOf({ situation, picture }) {
  return picture?.name ?? FACE_BY_SITUATION[situation] ?? FACE_WITHOUT_PICTURE;
}

/**
 * Whether a line has a swear word, so a mild one should be offered.
 * @param {string} line - what the chicken said
 * @returns {boolean} true for a rude line
 */
export function hasSwearWord(line) {
  return SWEAR_PATTERNS.some((pattern) => pattern.test(line.normalize('NFC')));
}

/**
 * A line without swear words for the same moment.
 * @param {string} situation - a key of the line groups, "wrongReading"
 * @returns {string} the line
 */
export function mildLineFor(situation) {
  return createLineChooser()(situation, HEAT.GRUMPY).text;
}

/**
 * What was done, in a few words.
 * @param {object} share - with `part`
 * @returns {string} "Part 5 · Điền từ", "Part 5 · 12 câu", "Đề thi thử · 200 câu"
 */
function labelOf(share) {
  const partNumber = share.part ?? (share.place?.includes('/listen/') ? 1 : null); // no Part: photos, or grammar
  const part = partNumber ? `Part ${partNumber}` : 'Ngữ pháp';
  if (share.kind === 'question') return partNumber ? `${part} · ${PART_NAMES[partNumber]}` : part;
  if (share.kind === 'set') return `${part} · ${share.results.length} câu`;
  const count = share.sections.reduce((sum, section) => sum + section.count, 0);
  return `${share.part ? part : 'Đề thi thử'} · ${count} câu`;
}
