// For content that is the same for everyone: an ETag, so a browser that already has the data gets
// 304 with no body, and a short Cache-Control. Used as an `onSend` hook on the content routes.

import { createHash } from 'node:crypto';
import { CONTENT_MAX_AGE_SECONDS } from '../rules/contentRules.js';

/**
 * `onSend` hook of content routes: adds an ETag and a short public Cache-Control to a 200 answer, and turns it
 * into an empty 304 when the browser already holds that ETag (`If-None-Match`).
 * @param {import('fastify').FastifyRequest} request - reads the `if-none-match` header
 * @param {import('fastify').FastifyReply} reply - gets the headers, and status 304 when nothing changed
 * @param {string | unknown} payload - the serialized answer (other payloads and non-200 answers pass unchanged)
 * @returns {Promise<string | unknown>} the payload to send: unchanged, or '' for a 304
 */
export async function addContentCacheHeaders(request, reply, payload) {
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
