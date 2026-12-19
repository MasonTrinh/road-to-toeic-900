// /app/v1/progress — see openapi.app.yaml.

import { handlePullProgressChanges, handlePushProgressChanges } from '../../controllers/progressController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';
import { REQUEST_LIMIT_BYTES } from '../../rules/progressRules.js';
import { pushProgressChangesSchema, pullProgressChangesSchema } from '../../schemas/progressSchema.js';

/**
 * Adds /app/v1/progress: pulling and pushing the signed-in learner's progress.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppProgressRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.get('/progress/changes', { schema: pullProgressChangesSchema }, handlePullProgressChanges);
  app.post(
    '/progress/batch',
    { schema: pushProgressChangesSchema, bodyLimit: REQUEST_LIMIT_BYTES },
    handlePushProgressChanges,
  );
}
