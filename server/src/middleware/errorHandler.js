// Every error leaves the server with one shape: { "error": "<message>" }.
// A thrown error may carry `status` (and `publicMessage` for what the caller sees);
// anything else is a 500 whose details stay in the log.

export function errorHandler(error, request, reply) {
  if (error.validation) return reply.code(400).send({ error: 'Bad request: ' + error.message });
  const status = error.status || error.statusCode || 500;
  if (status >= 500) request.log.error({ err: error, url: request.url }, 'request failed');
  const message = error.publicMessage || (status >= 500 ? 'Server error.' : error.message);
  return reply.code(status).send({ error: message });
}

export function notFoundHandler(request, reply) {
  return reply.code(404).send({ error: 'Not found.' });
}
