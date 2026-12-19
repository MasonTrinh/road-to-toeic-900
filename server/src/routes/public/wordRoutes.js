// /public/v1/words — see openapi.public.yaml. Looking up is open (limited); the rest needs a personal key.

import {
  handleCheckWordSaved,
  handleLookUpWord,
  handleRemoveSavedWord,
  handleSaveWord,
} from '../../controllers/wordController.js';
import { authenticateByExtensionKey } from '../../middleware/authenticateByExtensionKey.js';
import { limitWordLookupsPerMinute } from '../../middleware/limitWordLookupsPerMinute.js';
import { requireIdentifiedLearner } from '../../middleware/requireIdentifiedLearner.js';
import { lookUpWordSchema, saveWordSchema, savedWordIdSchema } from '../../schemas/wordSchema.js';

/**
 * Adds /public/v1/words for the extension: lookup is open (rate limited); check, save and remove need a personal key.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerPublicWordRoutes(app) {
  app.addHook('preHandler', authenticateByExtensionKey);
  app.post('/words/lookup', { schema: lookUpWordSchema, preHandler: limitWordLookupsPerMinute }, handleLookUpWord);
  app.get('/words/:id', { schema: savedWordIdSchema, preHandler: requireIdentifiedLearner }, handleCheckWordSaved);
  app.put('/words/:id', { schema: saveWordSchema, preHandler: requireIdentifiedLearner }, handleSaveWord);
  app.delete('/words/:id', { schema: savedWordIdSchema, preHandler: requireIdentifiedLearner }, handleRemoveSavedWord);
}
