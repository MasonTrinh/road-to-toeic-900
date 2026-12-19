// /app/v1/keys — see openapi.app.yaml.

import { handleGetOrCreateMyApiKey, handleResetMyApiKey } from '../../controllers/apiKeyController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';

/**
 * Adds /app/v1/keys: the signed-in learner's API key (get or create, reset).
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppApiKeyRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.post('/keys', handleGetOrCreateMyApiKey);
  app.post('/keys/reset', handleResetMyApiKey);
}
