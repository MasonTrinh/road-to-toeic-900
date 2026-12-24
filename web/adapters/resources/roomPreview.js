// A room read by the web server, for the preview of a pasted link. Not the browser's client (../client.js): that one
// needs the sign-in SDK, and a preview must never fail.

const API_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
/** A room is kept this long: a result never changes. Who joined since is read again, see fetchRoomForPreview. */
const REVALIDATE_SECONDS = 3600;
/** For both reads together: chat apps give up on a slow page. PROVISIONAL: no measured basis. */
const TIMEOUT_MS = 2500;

/**
 * One room, if it can be had quickly. When the sender is not in the kept copy, it is read once more past it.
 * @param {string} roomId - from the address
 * @param {?string} fromPlayerId - a well formed player id of the address, or null
 * @returns {Promise<?object>} the room; null when it is missing, the API is slow or away, or the answer is broken
 */
export async function fetchRoomForPreview(roomId, fromPlayerId) {
  if (!API_URL) return null;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const kept = await readRoom(roomId, { next: { revalidate: REVALIDATE_SECONDS }, signal });
  if (!kept || !fromPlayerId || kept.players.some((player) => player.id === fromPlayerId)) return kept;
  return (await readRoom(roomId, { cache: 'no-store', signal })) ?? kept;
}

/**
 * One read of the room.
 * @param {string} roomId - from the address
 * @param {object} options - of fetch: how long to keep the answer, and the time limit
 * @returns {Promise<?object>} the room; null on any failure
 */
async function readRoom(roomId, options) {
  try {
    const response = await fetch(`${API_URL}/app/v1/rooms/${encodeURIComponent(roomId)}`, options);
    return response.ok ? (await response.json()).room : null;
  } catch (error) {
    console.warn(`[room preview] could not read ${roomId}: ${error.message}`);
    return null;
  }
}
