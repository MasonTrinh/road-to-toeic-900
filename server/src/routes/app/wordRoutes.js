// /app/v1/words — the same services as /public/v1/words, for the signed-in web app.

import { check, lookup, remove, save } from '../../controllers/wordController.js';
import { authUser } from '../../middleware/authenticateSignedInLearner.js';
import { lookupSchema, saveSchema, wordIdSchema } from '../../schemas/wordSchema.js';

export async function appWordRoutes(app) {
  app.addHook('preHandler', authUser);
  app.post('/words/lookup', { schema: lookupSchema }, lookup);
  app.get('/words/:id', { schema: wordIdSchema }, check);
  app.put('/words/:id', { schema: saveSchema }, save);
  app.delete('/words/:id', { schema: wordIdSchema }, remove);
}
