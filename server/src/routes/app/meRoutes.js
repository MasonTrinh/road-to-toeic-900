// /app/v1/me — see openapi.app.yaml.

import { handleGetMyProfile, handleUpdateMyPreferences } from '../../controllers/meController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';
import { updateMyPreferencesSchema } from '../../schemas/customerSchema.js';

/**
 * Adds /app/v1/me: the signed-in learner's profile and preferences.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppMeRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.get('/me', handleGetMyProfile);
  app.patch('/me', { schema: updateMyPreferencesSchema }, handleUpdateMyPreferences);
}
