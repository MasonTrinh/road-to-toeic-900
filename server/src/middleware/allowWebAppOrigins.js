// Lets the web app (listed in APP_ORIGINS) call the API from the browser.
// The extension does not need this: its host permission bypasses CORS.

import { config } from '../config.js';

const ALLOWED_METHODS = 'GET, POST, PUT, PATCH, DELETE';
const ALLOWED_HEADERS = 'Authorization, Content-Type, X-Extension-Key, If-None-Match';
// How long a browser may reuse the answer to a preflight (OPTIONS) before asking again.
const PREFLIGHT_CACHE_SECONDS = 600;

/**
 * `onRequest` hook: lets the web app's origins (APP_ORIGINS) call the API from a browser (CORS), and answers
 * their preflight OPTIONS requests itself. Other origins get no CORS headers.
 * @param {import('fastify').FastifyRequest} request - reads the `origin` header and the method
 * @param {import('fastify').FastifyReply} reply - gets the CORS headers; sent at once (204) for a preflight
 * @returns {Promise<import('fastify').FastifyReply | undefined>} the sent reply for a preflight, else nothing
 */
export async function allowWebAppOrigins(request, reply) {
  const origin = request.headers.origin;
  if (!origin || !config.appOrigins.includes(origin)) return;
  reply.header('Access-Control-Allow-Origin', origin);
  reply.header('Vary', 'Origin');
  if (request.method === 'OPTIONS') {
    reply.header('Access-Control-Allow-Methods', ALLOWED_METHODS);
    reply.header('Access-Control-Allow-Headers', ALLOWED_HEADERS);
    reply.header('Access-Control-Max-Age', String(PREFLIGHT_CACHE_SECONDS));
    return reply.code(204).send();
  }
}
