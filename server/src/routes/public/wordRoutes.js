// /public/v1/words — see openapi.public.yaml. Looking up is open (limited); the rest needs a personal key.

import { check, lookup, remove, save } from '../../controllers/wordController.js';
import { authKey } from '../../middleware/authenticateByExtensionKey.js';
import { rateLimit } from '../../middleware/limitWordLookupsPerMinute.js';
import { requireCaller } from '../../middleware/requireIdentifiedLearner.js';
import { lookupSchema, saveSchema, wordIdSchema } from '../../schemas/wordSchema.js';

export async function publicWordRoutes(app) {
  app.addHook('preHandler', authKey);
  app.post('/words/lookup', { schema: lookupSchema, preHandler: rateLimit }, lookup);
  app.get('/words/:id', { schema: wordIdSchema, preHandler: requireCaller }, check);
  app.put('/words/:id', { schema: saveSchema, preHandler: requireCaller }, save);
  app.delete('/words/:id', { schema: wordIdSchema, preHandler: requireCaller }, remove);
}
