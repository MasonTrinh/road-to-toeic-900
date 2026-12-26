// Shared links: what a room holds, the board and its words, the link preview and the words of the story picture.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { FRIEND_DARES, ROOM_LINES, STORY_INVITATIONS } from '../packages/shared/angryChicken/lines.js';
import { LINE_GROUPS } from '../packages/shared/angryChicken/reactions.js';
import { ABSOLUTELY_BANNED_PATTERNS } from '../packages/shared/angryChicken/bannedWords.js';
import { scoreOf } from '../packages/shared/shareRoom.js';
import { sectionScores } from '../web/features/exam/rules/sectionScores.js';
import { balancedLines } from '../web/features/share/rules/canvasShapes.js';
import { linkPreviewOf } from '../web/features/share/rules/linkPreview.js';
import { examShare, firstPickOf, formsOf, questionShare, setShare } from '../web/features/share/rules/practiceShare.js';
import {
  boardLineFor,
  dareFor,
  joinedKeyOf,
  playedSentence,
  rankedPlayers,
  roomFacts,
  roomTitle,
  shareOf,
} from '../web/features/share/rules/roomBoard.js';
import { isSamePaper, resultOfRound } from '../web/features/share/rules/roomResult.js';
import { playerIdFrom, resultKeyOf, roomContentOf, roomPathOf } from '../web/features/share/rules/shareLink.js';
import { hasSwearWord, isAllRight, mildLineFor, storyFaceOf, storyOf } from '../web/features/share/rules/storyText.js';

const PLACE = 'day-4/exercises/p11';
const question = { id: 'd4-p11-q2', answer: 'C', stem: 'SECRET STEM' };

// One question: the first wrong letter is stored, the right answer never is.
const wrong = questionShare({ question, result: { picked: 'B', correct: false }, place: PLACE, part: 5 });
assert.deepEqual(roomContentOf(wrong), {
  content: { kind: 'question', place: PLACE, questionId: question.id, part: 5 },
  result: { picked: 'B' },
});
const right = questionShare({ question, result: { picked: 'C', correct: true }, place: PLACE, part: 5 });
assert.equal(roomContentOf(right).result.picked, null);
assert.ok(!JSON.stringify(roomContentOf(right)).includes('"C"'), 'a right pick would give the answer away');
const later = { picked: 'C', correct: true, firstPicked: 'A' };
assert.equal(questionShare({ question, result: later, place: PLACE, part: 5 }).picked, 'A', 'the first answer counts');
assert.equal(questionShare({ question: { id: 'q', answer: 'She left.' }, result: {}, place: PLACE }), null);
assert.equal(roomContentOf(null), null);
assert.equal(roomContentOf({ ...wrong, place: null, questionId: 'x2' }), null, 'no lesson and no test paper');

// A lesson set: right first time only; only questions answered by letter, so the sender's count is the friends'.
const setQuestions = [
  question,
  { id: 'x2', answer: 'A' },
  { id: 'x3', answer: null },
  { id: 'x4', answer: 'D' },
  { id: 'x5', answer: 'A whole sentence.' },
];
const kept = { [question.id]: { correct: true, tries: 1 }, x2: { correct: true, tries: 2 } };
const set = setShare({ questions: setQuestions, resultOf: ({ id }) => kept[id], place: PLACE, part: 5 });
assert.deepEqual(roomContentOf(set), {
  content: { kind: 'set', place: PLACE, questionIds: [], count: 3, part: 5 },
  result: { results: '100' },
});

// A random round names its questions; the papers are read once each.
const paperQuestions = ['2023-test-3-q105', '2024-test-1-q101', '2023-test-3-q106'].map((id) => ({ id, answer: 'A' }));
const round = setShare({ questions: paperQuestions, resultOf: () => null, place: null, part: 5 });
assert.deepEqual(
  roomContentOf(round).content.questionIds,
  paperQuestions.map(({ id }) => id),
);
assert.deepEqual(formsOf(round.questionIds), ['2023-test-3', '2024-test-1']);
assert.equal(roomContentOf({ ...round, results: [] }), null);
assert.equal(roomContentOf({ ...round, questionIds: ['x1'], results: [true] }), null);

// An exam: scores per section, never the answers.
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
assert.deepEqual(roomContentOf(exam), {
  content: { kind: 'exam', form: '2023-test-3', part: null, sections: attempt.sections },
  result: { scores: [1, 2] },
});

// The same questions with the same result reopen the same room; another result makes another one.
assert.equal(resultKeyOf(roomContentOf(wrong)), resultKeyOf(roomContentOf({ ...wrong })));
assert.notEqual(resultKeyOf(roomContentOf(wrong)), resultKeyOf(roomContentOf(right)));
assert.equal(roomPathOf('abc'), '/shared/abc');

// A board result can be shared again and gives the same room content.
for (const share of [wrong, set, round, exam]) {
  const { content, result } = roomContentOf(share);
  assert.deepEqual(roomContentOf(shareOf(content, result)), { content, result });
}

// What a friend sends: the result by first answers, as long as the room's set.
const { content: setContent } = roomContentOf(set);
assert.deepEqual(resultOfRound(setContent, ['right', 'blank', 'wrong']), { results: '100' });
assert.deepEqual(resultOfRound(setContent, ['right']), { results: '100' }, 'a question was removed since');
assert.deepEqual(resultOfRound(roomContentOf(wrong).content, ['right'], 'C'), { picked: null });
assert.deepEqual(resultOfRound(roomContentOf(wrong).content, ['wrong'], 'D'), { picked: 'D' });

// Ranking: the same score shares a rank, your row is marked.
const player = (id, results, isOwner = false) => ({ id, name: id, isOwner, result: { results } });
const room = { content: setContent, players: [player('Linh', '100', true), player('Nam', '111'), player('Ha', '001')] };
const ranked = rankedPlayers(room, 'Ha');
assert.deepEqual(
  ranked.map(({ name, rank, isYou }) => [name, rank, isYou]),
  [
    ['Nam', 1, false],
    ['Linh', 2, false],
    ['Ha', 2, true],
  ],
);
assert.equal(boardLineFor(ranked).line, ROOM_LINES.lost);
assert.equal(boardLineFor(rankedPlayers(room, null)).line, ROOM_LINES.peek, 'not played yet');
assert.equal(boardLineFor(rankedPlayers(room, 'Nam')).line, ROOM_LINES.won);
const tiedRoom = { content: setContent, players: [player('a', '110'), player('b', '011'), player('c', '000')] };
assert.equal(boardLineFor(rankedPlayers(tiedRoom, 'a')).line, ROOM_LINES.tied);
const middleRoom = { content: setContent, players: [player('a', '111'), player('b', '011'), player('c', '000')] };
assert.equal(boardLineFor(rankedPlayers(middleRoom, 'b')).line, ROOM_LINES.middle);
const fullRoom = { content: setContent, players: [player('a', '111'), player('b', '111')] };
assert.equal(boardLineFor(rankedPlayers(fullRoom, 'a')).line, ROOM_LINES.allRight);
const lonely = { content: setContent, players: [player('a', '101')] };
assert.equal(boardLineFor(rankedPlayers(lonely, 'a')).line, ROOM_LINES.alone.bad);
assert.deepEqual(scoreOf(setContent, { results: '101' }), { correct: 2, count: 3 });

// Ranks have no gaps, and the chicken's last place is the lowest score, whatever its rank number.
const boardOf = (marks, you) => {
  const players = marks.map((results, index) => player(`p${index}`, results));
  const board = rankedPlayers({ content: setContent, players }, `p${you}`);
  return { ranks: board.map(({ rank }) => rank), line: boardLineFor(board).line };
};
const topTie = ['111', '111', '111', '111', '110', '101', '011'];
assert.deepEqual(boardOf(topTie, 0), { ranks: [1, 1, 1, 1, 2, 2, 2], line: ROOM_LINES.tied });
assert.equal(boardOf(topTie, 6).line, ROOM_LINES.lost, 'rank 2 of 7 players is still last');
assert.deepEqual(boardOf(['111', '110', '100', '001'], 3), { ranks: [1, 2, 3, 3], line: ROOM_LINES.lost });
assert.equal(boardOf(['111', '110', '100', '001'], 1).line, ROOM_LINES.middle);
assert.deepEqual(boardOf(['110', '011', '101'], 2), { ranks: [1, 1, 1], line: ROOM_LINES.tied });
assert.deepEqual(boardOf(['111', '111'], 1), { ranks: [1, 1], line: ROOM_LINES.allRight });
assert.deepEqual(boardOf(['111'], 0), { ranks: [1], line: ROOM_LINES.alone.good });

// The join screen: the dare says how the sender did, never what they picked; who played.
assert.equal(dareFor(room), 'Linh đúng 1/3 ngay lần đầu. Vượt nổi không?');
const guestRoom = {
  content: roomContentOf(wrong).content,
  players: [{ id: 'g', name: 'Room owner', isOwner: true, result: { picked: 'B' } }],
};
assert.match(dareFor(guestRoom), /^Đứa bạn mày sai/);
assert.ok(!dareFor(guestRoom).includes('B '));
assert.equal(dareFor({ content: setContent, players: [] }), null);
assert.equal(playedSentence(room.players.slice(0, 1)), 'Linh has played');
assert.equal(playedSentence(room.players), 'Linh, Nam and Ha have played');
assert.equal(playedSentence([...room.players, player('Vy', '000')]), 'Linh, Nam, Ha and 1 more have played');

// Headings, without the test paper for an exam.
assert.equal(roomTitle(roomContentOf(exam).content, null), '2023 Test 3');
assert.equal(roomTitle(roomContentOf(wrong).content, { title: 'Exercise 3' }), 'One question from Exercise 3');
assert.equal(roomFacts(setContent), 'Part 5 · 3 questions');
assert.equal(roomFacts({ ...roomContentOf(wrong).content, part: null }), 'Grammar · 1 question');
assert.equal(roomFacts(roomContentOf(exam).content), 'Full test · 4 questions');

// The preview of a pasted link: only the sender's result, with or without a name.
const previewOf = (share, name = 'Linh') => {
  const { content, result } = roomContentOf(share);
  return linkPreviewOf({ content, players: [{ id: 'o', name, isOwner: true, result }, player('Nam', '111')] });
};
assert.equal(previewOf(set).title, 'Linh được 1/3. Bạn làm được mấy câu?');
assert.equal(previewOf(set, 'Room owner').title, 'Được 1/3. Bạn làm được mấy câu?');
assert.equal(previewOf(set).picture, 'set');
assert.equal(
  previewOf(set).description,
  '3 câu Part 5, làm lúc nào cũng được. Xong là thấy bảng điểm của cả nhóm. Không cần đăng nhập.',
);
assert.match(previewOf({ ...set, part: undefined }).description, /^3 câu ngữ pháp,/);
assert.equal(previewOf({ ...set, results: [true, true] }).picture, 'right');
assert.equal(previewOf(wrong).title, 'Linh vừa sai câu tiếng Anh này. Bạn thử xem?');
assert.equal(previewOf(wrong, 'Room owner').title, 'Vừa sai câu tiếng Anh này. Bạn thử xem?');
assert.equal(previewOf(wrong).picture, 'mistake');
assert.equal(previewOf(right).title, 'Linh làm đúng câu tiếng Anh này. Còn bạn?');
assert.equal(previewOf(right, 'Room owner').title, 'Làm đúng câu tiếng Anh này. Còn bạn?');
assert.equal(previewOf(right).picture, 'right');
assert.equal(previewOf(exam).title, 'Linh được 3/4 đề thi thử. Bạn thử không?');
assert.equal(previewOf(exam, 'Room owner').title, 'Được 3/4 đề thi thử. Bạn thử không?');
assert.equal(previewOf(exam).picture, 'mistake');
assert.match(previewOf(exam).description, /^Đề thi thử 4 câu, có tính giờ\./);
const general = linkPreviewOf(null);
assert.equal(general.title, 'Vào luyện tiếng Anh cùng bạn bè');
assert.deepEqual(linkPreviewOf({ content: setContent, players: [] }), general);
for (const share of [wrong, right, set, exam]) {
  const { title, description } = previewOf(share);
  assert.ok(!hasSwearWord(title) && !hasSwearWord(description) && !`${title} ${description}`.includes('SECRET'));
}
for (const picture of ['mistake', 'set', 'right']) {
  const file = new URL(`../web/public/brand/share-links/${picture}.jpg`, import.meta.url);
  assert.ok(statSync(file).size < 300 * 1024, `${picture}.jpg is too big for chat apps`);
}

// The first pick counts, also when a lesson question is answered right at the second try; Retry starts over.
assert.equal(firstPickOf(null, undefined, 'B'), 'B');
assert.equal(firstPickOf({ picked: 'B' }, 'B', 'C'), 'B');
assert.equal(firstPickOf({ picked: 'A' }, undefined, 'C'), 'A', 'answered before the screen opened');
assert.equal(firstPickOf({ tries: 0 }, 'B', 'C'), 'C', 'after Retry');

// The key of a joined room is the key sharing looks up, whatever the order of the server's fields.
for (const share of [wrong, set, round, exam]) {
  const shared = roomContentOf(share);
  const reordered = Object.fromEntries(Object.entries(shared.content).reverse());
  if (reordered.sections) reordered.sections = reordered.sections.map(({ label, count }) => ({ count, label }));
  assert.equal(joinedKeyOf(reordered, shared.result), resultKeyOf(shared));
}

// A paper changed since the room was made is not started.
const paperOf = (...counts) => ({ sections: counts.map((count) => ({ questions: Array(count).fill({}) })) });
assert.ok(isSamePaper(paperOf(2, 2), attempt.sections));
assert.ok(!isSamePaper(paperOf(2, 1), attempt.sections));
assert.ok(!isSamePaper(paperOf(2), attempt.sections));
assert.ok(!isSamePaper(null, attempt.sections));

// The preview follows who sends the link: Flower was right in a room whose creator was wrong.
const creatorId = '0123456789abcdef';
const flowerId = 'fedcba9876543210';
const lateId = 'aaaaaaaaaaaaaaaa';
const flowerRoomOf = (share, rightResult) => {
  const { content, result } = roomContentOf(share);
  const creator = { id: creatorId, name: 'Minh', isOwner: true, result };
  return { content, players: [creator, { id: flowerId, name: 'Flower', isOwner: false, result: rightResult }] };
};
const questionRoomOfMinh = flowerRoomOf(wrong, { picked: null });
assert.equal(linkPreviewOf(questionRoomOfMinh, flowerId).title, 'Flower làm đúng câu tiếng Anh này. Còn bạn?');
assert.equal(linkPreviewOf(questionRoomOfMinh, flowerId).picture, 'right');
for (const from of [creatorId, lateId, 'nonsense', null, undefined]) {
  assert.equal(linkPreviewOf(questionRoomOfMinh, from).title, 'Minh vừa sai câu tiếng Anh này. Bạn thử xem?', String(from));
  assert.equal(linkPreviewOf(questionRoomOfMinh, from).picture, 'mistake');
}
const setRoomOfMinh = flowerRoomOf(set, { results: '111' });
assert.equal(linkPreviewOf(setRoomOfMinh, flowerId).title, 'Flower được 3/3. Bạn làm được mấy câu?');
assert.equal(linkPreviewOf(setRoomOfMinh, flowerId).picture, 'right');
const examRoomOfMinh = flowerRoomOf(exam, { scores: [2, 2] });
assert.equal(linkPreviewOf(examRoomOfMinh, flowerId).title, 'Flower được 4/4 đề thi thử. Bạn thử không?');
assert.equal(linkPreviewOf(examRoomOfMinh, flowerId).picture, 'right');

// The link names its sender only with a well formed player id.
assert.equal(roomPathOf('abc', flowerId), `/shared/abc?from=${flowerId}`);
for (const from of [null, undefined, '', 'FEDCBA9876543210', `${flowerId}0`, '<script>', [flowerId, flowerId]]) {
  assert.equal(playerIdFrom(from), null, String(from));
  assert.equal(roomPathOf('abc', from), '/shared/abc');
}

// A sender missing from the kept copy costs one read past it, never more.
process.env.NEXT_PUBLIC_API_URL = 'http://api.test';
const { fetchRoomForPreview } = await import('../web/adapters/resources/roomPreview.js');
const lateRoom = { ...questionRoomOfMinh, players: [...questionRoomOfMinh.players, { id: lateId, name: 'Late' }] };
const readsFor = async (from, fresh) => {
  const reads = [];
  globalThis.fetch = async (address, options) => {
    reads.push(options.cache ?? 'kept');
    const room = options.cache === 'no-store' ? fresh : questionRoomOfMinh;
    return { ok: Boolean(room), json: async () => ({ room }) };
  };
  return { room: await fetchRoomForPreview('abc', from), reads };
};
assert.deepEqual((await readsFor(null, lateRoom)).reads, ['kept']);
assert.deepEqual((await readsFor(flowerId, lateRoom)).reads, ['kept']);
assert.deepEqual(await readsFor(lateId, lateRoom), { room: lateRoom, reads: ['kept', 'no-store'] });
assert.deepEqual((await readsFor('bbbbbbbbbbbbbbbb', lateRoom)).reads, ['kept', 'no-store']);
assert.deepEqual((await readsFor(lateId, null)).room, questionRoomOfMinh, 'the second read failed');

// The story: colour, words, and never the question or its answer.
const story = storyOf({ share: wrong, line: 'Sai rồi.', faceName: 'furious' });
assert.equal(story.who, 'Vừa sai một câu tiếng Anh');
assert.equal(story.label, 'Part 5 · Điền từ');
assert.equal(storyOf({ share: { ...set, part: undefined }, line: 'x', faceName: 'smirk' }).label, 'Ngữ pháp · 3 câu');
assert.ok(!JSON.stringify(story).includes('SECRET'));
assert.ok(isAllRight(right) && !isAllRight(set) && !isAllRight(exam));
assert.equal(storyOf({ share: exam, line: 'x', faceName: 'furious' }).label, 'Đề thi thử · 4 câu');
assert.equal(storyFaceOf({ situation: 'wrongReading', picture: { name: 'onFire' } }), 'onFire');

// Every face on screen has its large copy.
for (const file of readdirSync(new URL('../web/public/brand/chick-faces/', import.meta.url)))
  assert.ok(existsSync(new URL(`../web/public/brand/chick-stories/${file}`, import.meta.url)), file);

// Every moment the chicken can speak has a mild line.
for (const situation of Object.keys(LINE_GROUPS)) assert.ok(!hasSwearWord(mildLineFor(situation)), situation);

// Room lines and invitations: no swear words.
const linesOf = (value) => (typeof value === 'string' ? [value] : Object.values(value).flatMap(linesOf));
for (const line of linesOf([FRIEND_DARES, STORY_INVITATIONS, ROOM_LINES])) {
  assert.ok(!hasSwearWord(line), line);
  assert.ok(!ABSOLUTELY_BANNED_PATTERNS.some((pattern) => pattern.test(line.normalize('NFC'))), line);
}

// Wrapping: nothing lost, nothing too wide, no short last line.
const lines = balancedLines((text) => text.length, 'một hai ba bốn năm sáu bảy tám', 16);
assert.equal(lines.join(' '), 'một hai ba bốn năm sáu bảy tám');
assert.ok(lines.every((line) => line.length <= 16) && lines.at(-1).length > 8, lines.join('|'));
console.log('✓ shared rooms, their words and the story picture');
