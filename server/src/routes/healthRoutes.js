// Is the server alive. Uptime checks call it.

/**
 * Adds GET /healthz, which answers `{ ok: true }` as long as the server runs (for uptime checks).
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerHealthRoutes(app) {
  app.get('/healthz', async () => ({ ok: true }));
}
