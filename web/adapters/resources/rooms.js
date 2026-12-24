'use client';

// Rooms of a shared link (`/app/v1/rooms`): one doc per share, with everyone's result. Signing in is optional; with
// `signedIn` the server takes the name from the account. Every function throws ApiError (errors.js).

import { api } from '../client';
import { ApiError } from '../errors';

const BAD_REQUEST = 400;
const NOT_FOUND = 404;

/**
 * Makes a room; the caller is its first player.
 * @param {{content: object, result: object, guestKey: string}} room - see packages/shared/shareRoom.js
 * @param {boolean} signedIn - send the account's token
 * @returns {Promise<{room: object, playerId: string}>} the new room
 */
export function createRoom(room, signedIn) {
  return api('/rooms', { method: 'POST', body: room, signedIn });
}

/**
 * One room with its players.
 * @param {string} roomId - from the link
 * @returns {Promise<object>} `{ id, createdAt, content, players }`; throws ApiError 404 when there is none, also for an
 *   id the server calls malformed
 */
export async function fetchRoom(roomId) {
  try {
    return (await api(`/rooms/${encodeURIComponent(roomId)}`)).room;
  } catch (error) {
    if (error.status === BAD_REQUEST) throw new ApiError(NOT_FOUND, error.message);
    throw error;
  }
}

/**
 * Puts a result on the board. A player already there keeps the first result.
 * @param {string} roomId - from the link
 * @param {{result: object, guestKey: string, name?: string}} player - `name` for a guest
 * @param {boolean} signedIn - send the account's token
 * @returns {Promise<{room: object, playerId: string}>} the room; throws ApiError with code "room_full" when full
 */
export function joinRoom(roomId, player, signedIn) {
  return api(`/rooms/${encodeURIComponent(roomId)}/players`, { method: 'POST', body: player, signedIn });
}
