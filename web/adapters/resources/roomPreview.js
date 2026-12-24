// A room read by the web server, for the preview of a pasted link. Not the browser's client (../client.js): that one
// needs the sign-in SDK, and a preview must never fail.

const API_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
/** A room is read at most once in this time: the preview only shows the sender's result, which never changes. */
const REVALIDATE_SECONDS = 3600;
/** Chat apps give up on a slow page. PROVISIONAL: no measured basis. */
const TIMEOUT_MS = 2500;

/**
 * One room, if it can be had quickly.
 * @param {string} roomId - from the address
 * @returns {Promise<?object>} the room; null when it is missing, the API is slow or away, or the answer is broken
 */
export async function fetchRoomForPreview(roomId) {
  if (!API_URL) return null;
  try {
    const response = await fetch(`${API_URL}/app/v1/rooms/${encodeURIComponent(roomId)}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? (await response.json()).room : null;
  } catch (error) {
    console.warn(`[room preview] could not read ${roomId}: ${error.message}`);
    return null;
  }
}
