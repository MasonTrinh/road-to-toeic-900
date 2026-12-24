// What the room's screens show: the order of the players, the chicken's words, the headings. No React; tested by:
// npm run test:share.

import { FRIEND_DARES, NAMELESS_SENDER, ROOM_LINES } from '@road-to-toeic/shared/angryChicken/lines.js';
import { ROOM_OWNER_NAME, scoreOf } from '@road-to-toeic/shared/shareRoom.js';
import { resultKeyOf, roomContentOf } from './shareLink.js';

const AVATAR_COLOURS = 5;
/** Most names written out before "and N more". */
const NAMES_LISTED = 3;

/**
 * The players from first to last. The same score shares a rank and the next score takes the next number (1, 1, 2); who
 * played first stands first.
 * @param {{content: object, players: object[]}} room - as the API gives it
 * @param {?string} playerId - of the reader; null before playing
 * @returns {object[]} the players with `score: { correct, count }`, `rank` and `isYou`
 */
export function rankedPlayers({ content, players }, playerId) {
  const scored = players.map((player) => ({
    ...player,
    score: scoreOf(content, player.result),
    isYou: player.id === playerId,
  }));
  scored.sort((first, second) => second.score.correct - first.score.correct);
  const scoresFromBest = [...new Set(scored.map((player) => player.score.correct))];
  return scored.map((player) => ({ ...player, rank: 1 + scoresFromBest.indexOf(player.score.correct) }));
}

/**
 * What the chicken says above the board.
 * @param {object[]} ranked - from rankedPlayers
 * @returns {{line: string, isHappy: boolean}} the words, and whether it is pleased
 */
export function boardLineFor(ranked) {
  const you = ranked.find((player) => player.isYou);
  if (!you) return { line: ROOM_LINES.peek, isHappy: false };
  const isAllRight = ranked.every(({ score }) => score.correct === score.count);
  if (ranked.length === 1) {
    return { line: isAllRight ? ROOM_LINES.alone.good : ROOM_LINES.alone.bad, isHappy: isAllRight };
  }
  if (isAllRight) return { line: ROOM_LINES.allRight, isHappy: true };
  if (you.rank === 1) {
    const isShared = ranked.filter((player) => player.rank === 1).length > 1;
    return isShared ? { line: ROOM_LINES.tied, isHappy: false } : { line: ROOM_LINES.won, isHappy: true };
  }
  const isLast = ranked.every(({ score }) => score.correct >= you.score.correct);
  return { line: isLast ? ROOM_LINES.lost : ROOM_LINES.middle, isHappy: false };
}

/**
 * The dare of the join screen. It says how the sender did, never what they picked.
 * @param {{content: object, players: object[]}} room - as the API gives it
 * @returns {?string} the line; null without the sender
 */
export function dareFor({ content, players }) {
  const owner = players.find((player) => player.isOwner);
  if (!owner) return null;
  const { correct, count } = scoreOf(content, owner.result);
  const name = owner.name === ROOM_OWNER_NAME ? NAMELESS_SENDER : owner.name;
  return FRIEND_DARES[content.kind][correct === count ? 'good' : 'bad']
    .replace('{name}', name)
    .replace('{score}', `${correct}/${count}`);
}

/**
 * Who has played, in one sentence.
 * @param {{name: string}[]} players - of the room
 * @returns {string} "Nam, Linh and Hà have played"
 */
export function playedSentence(players) {
  const names = players.slice(0, NAMES_LISTED).map((player) => player.name);
  const others = players.length - names.length;
  if (others) return `${names.join(', ')} and ${others} more have played`;
  if (names.length === 1) return `${names[0]} has played`;
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)} have played`;
}

/**
 * The colour of a player's initial: the same for the same name.
 * @param {string} name - of the player
 * @returns {number} 0 to 4
 */
export function avatarColourOf(name) {
  return name.charCodeAt(0) % AVATAR_COLOURS;
}

/**
 * The heading of a room.
 * @param {object} content - of the room
 * @param {?object} set - its questions from loadSharedQuestions; null for a test, or while they load
 * @returns {string} e.g. "Exercise 3: Perfect tenses"
 */
export function roomTitle(content, set) {
  if (content.kind === 'exam') return testName(content.form);
  if (!set) return 'Shared questions';
  return content.kind === 'question' ? `One question from ${set.title}` : set.title;
}

/**
 * The small line under the heading.
 * @param {object} content - of the room
 * @returns {string} e.g. "Grammar · 10 questions"
 */
export function roomFacts(content) {
  if (content.kind === 'exam') {
    const count = content.sections.reduce((sum, section) => sum + section.count, 0);
    return `${content.part ? `Part ${content.part}` : 'Full test'} · ${count} questions`;
  }
  const lesson = content.place?.includes('/listen/') ? 'Listening' : 'Grammar';
  const count = content.kind === 'set' ? content.count : 1;
  return `${content.part ? `Part ${content.part}` : lesson} · ${count} ${count === 1 ? 'question' : 'questions'}`;
}

/**
 * A result of the board as something to share again, see rules/practiceShare.js.
 * @param {object} content - of the room
 * @param {object} result - of the reader
 * @returns {object} for ShareButton
 */
export function shareOf(content, result) {
  const { kind, place, part } = content;
  if (kind === 'question') return { kind, place, part, questionId: content.questionId, picked: result.picked };
  if (kind === 'set') {
    const results = [...result.results].map((mark) => mark === '1');
    return { kind, place, part, questionIds: content.questionIds, results };
  }
  const sections = content.sections.map((section, index) => ({ ...section, correct: result.scores[index] }));
  return { kind, form: content.form, part, sections };
}

/**
 * The memory key of a result put on a room's board. Built the way sharing builds it: the server may give the fields of
 * `content` in another order.
 * @param {object} content - of the room, as the API gave it
 * @param {object} result - just sent
 * @returns {string} the key sharing the same result looks up
 */
export function joinedKeyOf(content, result) {
  return resultKeyOf(roomContentOf(shareOf(content, result)));
}

/**
 * A test by its id; the board does not load the paper.
 * @param {string} form - "2023-test-3"
 * @returns {string} "2023 Test 3"
 */
function testName(form) {
  return form.replaceAll('-', ' ').replace(/\btest\b/, 'Test');
}
