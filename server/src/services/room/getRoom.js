// One room with its board. Anyone with the link may read it.

import { roomAnswerOf } from '../../rules/roomRules.js';
import { httpError } from '../../utils/httpError.js';

/**
 * Reads a room.
 * @param {Dependencies} dependencies - uses roomRepository
 * @param {string} roomId - the room
 * @returns {Promise<{ id: string, createdAt: string, content: object, players: object[] }>} throws 404 for no such
 *   room
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getRoom({ roomRepository }, roomId) {
  const roomDocument = await roomRepository.readRoomDocument(roomId);
  if (!roomDocument) throw httpError(404, 'This room does not exist.');
  return roomAnswerOf(roomId, roomDocument);
}
