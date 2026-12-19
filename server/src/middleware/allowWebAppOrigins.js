// Lets the web app (listed in APP_ORIGINS) call the API from the browser.
// The extension does not need this: its host permission bypasses CORS.

import { config } from '../config.js';

const ALLOWED_METHODS = 'GET, POST, PUT, PATCH, DELETE';
const ALLOWED_HEADERS = 'Authorization, Content-Type, X-Extension-Key, If-None-Match';
// How long a browser may reuse the answer to a preflight (OPTIONS) before asking again.
const PREFLIGHT_CACHE_SECONDS = 600;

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
