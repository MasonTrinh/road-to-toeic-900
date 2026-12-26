// What a pasted room link shows in a chat app: title, description and picture. Only the result of who sent it, never a
// question, an answer or how many played (chat apps keep the first preview for long). No React; tested by:
// npm run test:share.

import { ROOM_OWNER_NAME, scoreOf } from '@toopeak/shared/shareRoom.js';

/** When the room cannot be read. */
const GENERAL_PREVIEW = {
  title: 'Vào luyện tiếng Anh cùng bạn bè',
  description: 'Làm câu hỏi tiếng Anh rồi xem bảng điểm của cả nhóm. Không cần đăng nhập.',
  picture: 'set',
};
const AFTERWARDS = 'Xong là thấy bảng điểm của cả nhóm. Không cần đăng nhập.';

/**
 * The preview of a room's link.
 * @param {?{content: object, players: object[]}} room - as the API gives it; null when it could not be read
 * @param {?string} [fromPlayerId] - who sent the link; the creator when missing or not in the room
 * @returns {{title: string, description: string, picture: 'mistake'|'set'|'right'}} `picture` names a file of
 *   public/brand/share-links
 */
export function linkPreviewOf(room, fromPlayerId) {
  const sender =
    room?.players.find((player) => player.id === fromPlayerId) ?? room?.players.find((player) => player.isOwner);
  if (!sender) return GENERAL_PREVIEW;
  const { content } = room;
  const score = scoreOf(content, sender.result);
  const name = sender.name === ROOM_OWNER_NAME ? '' : sender.name;
  return {
    title: titleOf(content.kind, name, score),
    description: descriptionOf(content, score.count),
    picture: pictureOf(content.kind, score),
  };
}

/**
 * The sender's result and a dare.
 * @param {string} kind - 'question' | 'set' | 'exam'
 * @param {string} name - of the sender; '' for a guest who made the room
 * @param {{correct: number, count: number}} score - of the sender
 * @returns {string} e.g. "Linh được 8/10. Bạn làm được mấy câu?"
 */
function titleOf(kind, name, { correct, count }) {
  if (kind === 'question') {
    return correct === count
      ? sentenceOf(name, 'làm đúng câu tiếng Anh này. Còn bạn?')
      : sentenceOf(name, 'vừa sai câu tiếng Anh này. Bạn thử xem?');
  }
  if (kind === 'exam') return sentenceOf(name, `được ${correct}/${count} đề thi thử. Bạn thử không?`);
  return sentenceOf(name, `được ${correct}/${count}. Bạn làm được mấy câu?`);
}

/**
 * A sentence with or without its subject.
 * @param {string} name - '' to start with the verb
 * @param {string} rest - "được 8/10. …"
 * @returns {string} with a capital first letter
 */
function sentenceOf(name, rest) {
  return name ? `${name} ${rest}` : rest[0].toUpperCase() + rest.slice(1);
}

/**
 * What there is to do.
 * @param {object} content - of the room
 * @param {number} count - questions
 * @returns {string} e.g. "10 câu ngữ pháp, làm lúc nào cũng được. …"
 */
function descriptionOf({ kind, part, place }, count) {
  if (kind === 'exam') return `Đề thi thử ${count} câu, có tính giờ. ${AFTERWARDS}`;
  const lesson = place?.includes('/listen/') ? 'nghe' : 'ngữ pháp';
  return `${count} câu ${part ? `Part ${part}` : lesson}, làm lúc nào cũng được. ${AFTERWARDS}`;
}

/**
 * The colour of the picture, as on the story picture.
 * @param {string} kind - of the room
 * @param {{correct: number, count: number}} score - of the sender
 * @returns {'mistake'|'set'|'right'} all right is green, a finished set purple, a mistake red
 */
function pictureOf(kind, { correct, count }) {
  if (correct === count) return 'right';
  return kind === 'set' ? 'set' : 'mistake';
}
