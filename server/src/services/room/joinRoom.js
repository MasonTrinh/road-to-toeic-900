// Puts a friend's result on the board of a room. The first result of a player stays.

import { cleanNameOf } from '../../../../packages/shared/shareRoom.js';
import { NAMELESS_ACCOUNT_NAME, isResultFitting, isRoomFull, playerIdOf, roomAnswerOf } from '../../rules/roomRules.js';
import { httpError } from '../../utils/httpError.js';
import { recordRoomWriteWithinLimits } from './recordRoomWriteWithinLimits.js';

/**
 * Adds a player to a room. The room is read and checked before the write is counted, so a missing or full room, or
 * a player already in it, uses none of the day's writes; the transaction checks again.
 * @param {Dependencies} dependencies - uses roomRepository, limitCounter, now
 * @param {{ roomId: string, result: object, guestKey: string, name?: string }} joinRequest - `name` is a guest's
 * @param {{ learnerId: string | null, name: string, ip: string }} joiner - learnerId null for a guest
 * @returns {Promise<{ room: object, playerId: string }>} throws 404 for no such room, 409 `room_full`, 400 for an
 *   empty guest name or a result of another content, 429 over a limit, 503 when writes cannot be counted
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function joinRoom(dependencies, joinRequest, joiner) {
  const { roomId, result, guestKey } = joinRequest;
  const playerId = playerIdOf(roomId, joiner.learnerId ?? guestKey);
  const found = existingRoom(await dependencies.roomRepository.readRoomDocument(roomId));
  if (found.players[playerId]) return { room: roomAnswerOf(roomId, found), playerId };
  assertRoomHasPlace(found);
  if (!isResultFitting(found.content, result)) throw httpError(400, 'This result does not belong to this room.');
  const player = { name: playerNameOf(joinRequest, joiner), isOwner: false, result, playedAt: dependencies.now() };
  await recordRoomWriteWithinLimits(dependencies, joiner.learnerId ?? joiner.ip);
  const joined = await dependencies.roomRepository.updateRoomDocument(roomId, (current) =>
    roomWithPlayer(existingRoom(current), playerId, player),
  );
  return { room: roomAnswerOf(roomId, joined), playerId };
}

/**
 * The room with one more player.
 * @param {{ players: object }} roomDocument - as it stands in the transaction
 * @param {string} playerId - the joiner
 * @param {object} player - `{ name, isOwner, result, playedAt }`
 * @returns {object | null} the next document; null when the player is already there; throws 409 when full
 */
function roomWithPlayer(roomDocument, playerId, player) {
  if (roomDocument.players[playerId]) return null;
  assertRoomHasPlace(roomDocument);
  return { ...roomDocument, players: { ...roomDocument.players, [playerId]: player } };
}

/**
 * The name the board shows: the account's when signed in, else the one typed.
 * @param {{ name?: string }} joinRequest - the typed name
 * @param {{ learnerId: string | null, name: string }} joiner - the account
 * @returns {string} throws 400 when a guest's name is empty once cleaned
 */
function playerNameOf({ name: typedName = '' }, { learnerId, name: accountName }) {
  if (learnerId) return cleanNameOf(accountName) || NAMELESS_ACCOUNT_NAME;
  const guestName = cleanNameOf(typedName);
  if (!guestName) throw httpError(400, 'Type your name.');
  return guestName;
}

/**
 * Refuses a room that is not there.
 * @param {object | null} roomDocument - what was read
 * @returns {object} the same document; throws 404 for null
 */
function existingRoom(roomDocument) {
  if (!roomDocument) throw httpError(404, 'This room does not exist.');
  return roomDocument;
}

/**
 * Refuses a room with no place left.
 * @param {{ players: object }} roomDocument - as read
 * @returns {void} throws 409 with code `room_full`
 */
function assertRoomHasPlace(roomDocument) {
  if (isRoomFull(roomDocument)) throw Object.assign(httpError(409, 'This room is full.'), { publicCode: 'room_full' });
}
