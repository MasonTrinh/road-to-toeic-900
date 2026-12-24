// Share links, the words of the story picture and the friend's page. Link round trips use every kind of share.
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { FRIEND_DARES, FRIEND_VERDICTS, STORY_INVITATIONS } from '../packages/shared/angryChicken/lines.js';
import { LINE_GROUPS } from '../packages/shared/angryChicken/reactions.js';
import { ABSOLUTELY_BANNED_PATTERNS } from '../packages/shared/angryChicken/bannedWords.js';
import { sectionScores } from '../web/features/exam/rules/sectionScores.js';
import { balancedLines } from '../web/features/share/rules/canvasShapes.js';
import { dareFor, scoreOfPractice, verdictFor } from '../web/features/share/rules/friendText.js';
import { examShare, formsOf, questionShare, setShare } from '../web/features/share/rules/practiceShare.js';
import { cleanNameOf, shareFromQuery, sharePathOf } from '../web/features/share/rules/shareLink.js';
import { hasSwearWord, isAllRight, mildLineFor, storyFaceOf, storyOf } from '../web/features/share/rules/storyText.js';

const read = (path) => shareFromQuery(new URLSearchParams(path.split('?')[1]));
const PLACE = 'day-4/exercises/p11';
const question = { id: 'd4-p11-q2', answer: 'C', stem: 'SECRET STEM' };

// One question: what was picked is in the link, the right answer never is.
const wrong = questionShare({ question, result: { picked: 'B', correct: false }, place: PLACE, part: 5 });
assert.equal(sharePathOf(wrong), '/shared?at=day-4%2Fexercises%2Fp11&q=d4-p11-q2&p=B');
assert.deepEqual(read(sharePathOf(wrong, 'Linh')), {
  kind: 'question',
  place: PLACE,
  questionId: question.id,
  picked: 'B',
  name: 'Linh',
});
const right = questionShare({ question, result: { picked: 'C', correct: true }, place: PLACE, part: 5 });
assert.equal(read(sharePathOf(right)).picked, null);
assert.ok(!sharePathOf(right).includes('=C'), 'a right pick would give the answer away');

// A lesson set: right first time only; questions without an answer key are left out.
const setQuestions = [question, { id: 'x2', answer: 'A' }, { id: 'x3', answer: null }, { id: 'x4', answer: 'D' }];
const kept = {
  [question.id]: { correct: true, tries: 1 },
  x2: { correct: true, tries: 2 },
  x3: { correct: true, tries: 1 },
};
const set = setShare({ questions: setQuestions, resultOf: ({ id }) => kept[id], place: PLACE, part: 5 });
assert.deepEqual(set.results, [true, false, false]);
assert.deepEqual(read(sharePathOf(set)), {
  kind: 'set',
  place: PLACE,
  questionIds: [],
  results: set.results,
  name: '',
});

// A random round names its questions; the papers are read once each.
const roundQuestions = ['2023-test-3-q105', '2024-test-1-q101', '2023-test-3-q106'].map((id) => ({ id, answer: 'A' }));
const round = setShare({ questions: roundQuestions, resultOf: () => null, place: null, part: 5 });
assert.deepEqual(
  read(sharePathOf(round)).questionIds,
  roundQuestions.map(({ id }) => id),
);
assert.deepEqual(formsOf(round.questionIds), ['2023-test-3', '2024-test-1']);

// An exam: scores per section.
const answers = ['A', 'B', 'C', 'D'].map((answer, index) => ({ answer, picked: index ? answer : null }));
const attempt = {
  paperId: '2023-test-3',
  only: null,
  label: 'Test 34',
  total: 4,
  answers,
  sections: [
    { label: 'Listening', count: 2 },
    { label: 'Reading', count: 2 },
  ],
};
const exam = examShare(attempt, sectionScores(attempt));
assert.deepEqual(read(sharePathOf(exam)), { kind: 'exam', form: '2023-test-3', part: null, scores: [1, 2], name: '' });
assert.equal(read(sharePathOf({ ...exam, part: 5, scores: [20] })).part, 5);

// A link edited by hand is refused, not half read.
for (const query of [
  '',
  'at=day-4/exercises/p11',
  'at=../../x&r=101',
  'at=day-4/exercises/p11&r=12',
  'q=x&p=B',
  'at=day-4/exercises/p11&q=x&p=E',
  'at=day-4/exercises/p11&q=<b>&p=B',
  'ids=2023-test-3-q1&r=11',
  'ids=nothing&r=1',
  'test=2023-test-3&s=abc',
  'test=a/b&s=1',
  'test=2023-test-3&part=9&s=1',
  `at=day-4/exercises/p11&r=${'1'.repeat(201)}`,
])
  assert.equal(shareFromQuery(new URLSearchParams(query)), null, query);

// Names: short, plain text, Vietnamese kept.
assert.equal(cleanNameOf('  Hoàng   Ánh <b>'), 'Hoàng Ánh b');
assert.equal(cleanNameOf('http://spam.example/abcdefgh').length <= 16, true);
assert.equal(cleanNameOf('🐔'), '');

// The story: colour, words, and never the question or its answer.
const story = storyOf({ share: wrong, line: 'Sai rồi.', faceName: 'furious', name: '' });
assert.equal(story.who, 'Vừa sai một câu TOEIC');
assert.equal(storyOf({ share: wrong, line: 'x', faceName: 'furious', name: 'Linh' }).who, 'Linh vừa sai một câu TOEIC');
assert.equal(story.label, 'Part 5 · Điền từ');
assert.equal(
  storyOf({ share: { ...set, part: undefined }, line: 'x', faceName: 'smirk', name: '' }).label,
  'Ngữ pháp · 3 câu',
);
assert.ok(!JSON.stringify(story).includes('SECRET'));
assert.ok(isAllRight(right) && !isAllRight(set) && !isAllRight(exam));
assert.equal(storyOf({ share: exam, line: 'x', faceName: 'furious', name: '' }).label, 'Đề thi thử · 4 câu');
assert.equal(storyFaceOf({ situation: 'wrongReading', picture: { name: 'onFire' } }), 'onFire');

// Every face on screen has its large copy.
for (const file of readdirSync(new URL('../web/public/brand/chick-faces/', import.meta.url)))
  assert.ok(existsSync(new URL(`../web/public/brand/chick-stories/${file}`, import.meta.url)), file);

// Every moment the chicken can speak has a mild line.
for (const situation of Object.keys(LINE_GROUPS)) assert.ok(!hasSwearWord(mildLineFor(situation)), situation);

// The friend's page: the dare hides the sender's pick, the verdict compares shares of right answers.
assert.equal(
  dareFor({ kind: 'set', name: 'Linh' }, { correct: 3, count: 5 }),
  'Linh đúng 3/5 ngay lần đầu. Vượt nổi không?',
);
assert.match(dareFor({ kind: 'question', name: '' }, scoreOfPractice(wrong)), /^Đứa bạn mày sai/);
assert.equal(verdictFor({ correct: 1, count: 1 }, { correct: 0, count: 1 }).line, FRIEND_VERDICTS.won);
assert.equal(verdictFor({ correct: 3, count: 6 }, { correct: 3, count: 5 }).line, FRIEND_VERDICTS.lost);
assert.equal(verdictFor({ correct: 2, count: 4 }, { correct: 1, count: 2 }).line, FRIEND_VERDICTS.tied);
assert.equal(verdictFor({ correct: 5, count: 5 }, { correct: 5, count: 5 }).line, FRIEND_VERDICTS.bothRight);
const newLines = [FRIEND_DARES, STORY_INVITATIONS].flatMap((group) => Object.values(group).flatMap(Object.values));
for (const line of [...newLines, ...Object.values(FRIEND_VERDICTS)]) {
  assert.ok(!hasSwearWord(line), line);
  assert.ok(!ABSOLUTELY_BANNED_PATTERNS.some((pattern) => pattern.test(line.normalize('NFC'))), line);
}

// Wrapping: nothing lost, nothing too wide, no short last line.
const lines = balancedLines((text) => text.length, 'một hai ba bốn năm sáu bảy tám', 16);
assert.equal(lines.join(' '), 'một hai ba bốn năm sáu bảy tám');
assert.ok(lines.every((line) => line.length <= 16) && lines.at(-1).length > 8, lines.join('|'));
console.log('✓ share links, story words and the friend page rules');
