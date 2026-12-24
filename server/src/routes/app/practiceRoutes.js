// /app/v1 practice by Part — see openapi.app.yaml. Open to everyone; apart from contentRoutes because it must not be cached.

import { handleDrawPracticeQuestions } from '../../controllers/practiceController.js';
import { drawPracticeQuestionsSchema } from '../../schemas/practiceSchema.js';

/**
 * Adds the /app/v1 practice route.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the route to
 * @returns {Promise<void>}
 */
export async function registerAppPracticeRoutes(app) {
  app.get('/practice-questions', { schema: drawPracticeQuestionsSchema }, handleDrawPracticeQuestions);
}
