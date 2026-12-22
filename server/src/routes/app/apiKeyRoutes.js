// /app/v1/keys — see openapi.app.yaml.

import {
  handleCreateMyApiKey,
  handleGetMyApiKeyStatus,
  handleResetMyApiKey,
} from '../../controllers/apiKeyController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';

/**
 * Adds /app/v1/keys: the signed-in learner's API key (status, create, reset).
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppApiKeyRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.get('/keys', handleGetMyApiKeyStatus);
  app.post('/keys', handleCreateMyApiKey);
  app.post('/keys/reset', handleResetMyApiKey);
}
