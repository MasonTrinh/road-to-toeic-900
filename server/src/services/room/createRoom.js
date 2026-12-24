// Makes a room from what the sender just did; the sender is its owner and first player.

import { ROOM_OWNER_NAME, cleanNameOf } from '../../../../packages/shared/shareRoom.js';
import {
  isContentConsistent,
  isResultFitting,
  playerIdOf,
  roomAnswerOf,
  storedContentOf,
} from '../../rules/roomRules.js';
import { httpError } from '../../utils/httpError.js';
import { recordRoomWriteWithinLimits } from './recordRoomWriteWithinLimits.js';

/**
 * Creates a room.
 * @param {Dependencies} dependencies - uses roomRepository, limitCounter, now
 * @param {{ content: object, result: object, guestKey: string }} roomRequest - as the schema accepts it
 * @param {{ learnerId: string | null, name: string, ip: string }} sender - learnerId null for a guest
 * @returns {Promise<{ room: object, playerId: string }>} throws 400 when content and result do not fit, 429 over a
 *   limit, 503 when writes cannot be counted
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function createRoom(dependencies, { content, result, guestKey }, { learnerId, name, ip }) {
  if (!isContentConsistent(content) || !isResultFitting(content, result))
    throw httpError(400, 'This result cannot be shared.');
  await recordRoomWriteWithinLimits(dependencies, learnerId ?? ip);
  const createdAt = dependencies.now();
  const owner = { name: cleanNameOf(name) || ROOM_OWNER_NAME, isOwner: true, result, playedAt: createdAt };
  const identity = learnerId ?? guestKey;
  const { roomId, document } = await dependencies.roomRepository.createRoomDocument((newRoomId) => ({
    createdAt,
    content: storedContentOf(content),
    players: { [playerIdOf(newRoomId, identity)]: owner },
  }));
  return { room: roomAnswerOf(roomId, document), playerId: playerIdOf(roomId, identity) };
}
