// /app/v1/progress — see openapi.app.yaml.

import { batch, changes } from '../../controllers/progressController.js';
import { authUser } from '../../middleware/authenticateSignedInLearner.js';
import { REQUEST_LIMIT_BYTES } from '../../rules/progressRules.js';
import { batchSchema, changesSchema } from '../../schemas/progressSchema.js';

export async function appProgressRoutes(app) {
  app.addHook('preHandler', authUser);
  app.get('/progress/changes', { schema: changesSchema }, changes);
  app.post('/progress/batch', { schema: batchSchema, bodyLimit: REQUEST_LIMIT_BYTES }, batch);
}
