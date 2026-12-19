// /app/v1/keys — see openapi.app.yaml.

import { handleGetOrCreateMyExtensionKey, handleResetMyExtensionKey } from '../../controllers/apiKeyController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';

/**
 * Adds /app/v1/keys: the signed-in learner's extension key (get or create, reset).
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppKeyRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.post('/keys', handleGetOrCreateMyExtensionKey);
  app.post('/keys/reset', handleResetMyExtensionKey);
}
