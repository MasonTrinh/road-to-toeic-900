// /app/v1/words — the same services as /public/v1/words, for the signed-in web app.

import {
  handleCheckWordSaved,
  handleLookUpWord,
  handleRemoveSavedWord,
  handleSaveWord,
} from '../../controllers/wordController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';
import { lookUpWordSchema, saveWordSchema, savedWordIdSchema } from '../../schemas/wordSchema.js';

export async function registerAppWordRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.post('/words/lookup', { schema: lookUpWordSchema }, handleLookUpWord);
  app.get('/words/:id', { schema: savedWordIdSchema }, handleCheckWordSaved);
  app.put('/words/:id', { schema: saveWordSchema }, handleSaveWord);
  app.delete('/words/:id', { schema: savedWordIdSchema }, handleRemoveSavedWord);
}
