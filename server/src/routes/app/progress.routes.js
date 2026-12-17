// /app/v1/progress — see openapi.app.yaml.

import { batch, changes } from '../../controllers/progress.controller.js';
import { authUser } from '../../middleware/authUser.js';
import { REQUEST_LIMIT_BYTES } from '../../rules/progress.rules.js';
import { batchSchema, changesSchema } from '../../schemas/progress.schema.js';

export async function appProgressRoutes(app) {
  app.addHook('preHandler', authUser);
  app.get('/progress/changes', { schema: changesSchema }, changes);
  app.post('/progress/batch', { schema: batchSchema, bodyLimit: REQUEST_LIMIT_BYTES }, batch);
}
