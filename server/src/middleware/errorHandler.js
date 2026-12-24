// Every error leaves the server with one shape: { "error": "<message>" }.
// A thrown error may carry `status` (and `publicMessage` for what the caller sees);
// anything else is a 500 whose details stay in the log.

/**
 * Fastify's error handler: every error leaves as `{ error: <message> }`. A schema failure is 400; an error
 * with `status` keeps it and shows `publicMessage` (and `code` when it has a `publicCode`); anything else is a 500 whose details stay in the log.
 * @param {Error & { validation?: unknown, status?: number, statusCode?: number, publicMessage?: string,
 *   publicCode?: string }} error
 * @param {import('fastify').FastifyRequest} request - its logger records 5xx errors with the URL
 * @param {import('fastify').FastifyReply} reply - sends the answer
 * @returns {import('fastify').FastifyReply} the sent reply
 */
export function errorHandler(error, request, reply) {
  if (error.validation) return reply.code(400).send({ error: 'Bad request: ' + error.message });
  const status = error.status || error.statusCode || 500;
  if (status >= 500) request.log.error({ err: error, url: request.url }, 'request failed');
  const message = error.publicMessage || (status >= 500 ? 'Server error.' : error.message);
  const body = error.publicCode ? { error: message, code: error.publicCode } : { error: message };
  return reply.code(status).send(body);
}

/**
 * Fastify's handler for a path no route serves: 404 in the shared error shape.
 * @param {import('fastify').FastifyRequest} request - not read
 * @param {import('fastify').FastifyReply} reply - sends `{ error: 'Not found.' }`
 * @returns {import('fastify').FastifyReply} the sent reply
 */
export function notFoundHandler(request, reply) {
  return reply.code(404).send({ error: 'Not found.' });
}
