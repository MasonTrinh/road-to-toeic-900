// For content that is the same for everyone: an ETag, so a browser that already has the data gets
// 304 with no body, and a short Cache-Control. Used as an `onSend` hook on the content routes.

import { createHash } from 'node:crypto';

// PROVISIONAL: content only changes when the owner pushes it; no measured basis for the number yet.
export const CONTENT_MAX_AGE_SECONDS = 60;

export async function cacheHeaders(request, reply, payload) {
  if (reply.statusCode !== 200 || typeof payload !== 'string') return payload;
  const etag = `"${createHash('sha1').update(payload).digest('base64url')}"`;
  reply.header('ETag', etag);
  reply.header('Cache-Control', `public, max-age=${CONTENT_MAX_AGE_SECONDS}`);
  if (request.headers['if-none-match'] === etag) {
    reply.code(304);
    return '';
  }
  return payload;
}
