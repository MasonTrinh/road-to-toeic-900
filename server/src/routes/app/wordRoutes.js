// /app/v1/words — the same services as /public/v1/words, for the signed-in web app.

import {
  handleCheckWordSaved,
  handleLookUpWord,
  handleRemoveSavedWord,
  handleSaveWord,
} from '../../controllers/wordController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';
import { lookUpWordSchema, saveWordSchema, savedWordIdSchema } from '../../schemas/wordSchema.js';

/**
 * Adds /app/v1/words for the signed-in web app: lookup, check, save, remove.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppWordRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.post('/words/lookup', { schema: lookUpWordSchema }, handleLookUpWord);
  app.get('/words/:id', { schema: savedWordIdSchema }, handleCheckWordSaved);
  app.put('/words/:id', { schema: saveWordSchema }, handleSaveWord);
  app.delete('/words/:id', { schema: savedWordIdSchema }, handleRemoveSavedWord);
}
