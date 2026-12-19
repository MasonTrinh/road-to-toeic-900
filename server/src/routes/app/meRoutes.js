// /app/v1/me — see openapi.app.yaml.

import { patchMe, readMe } from '../../controllers/meController.js';
import { authUser } from '../../middleware/authenticateSignedInLearner.js';
import { updateMeSchema } from '../../schemas/meSchema.js';

export async function appMeRoutes(app) {
  app.addHook('preHandler', authUser);
  app.get('/me', readMe);
  app.patch('/me', { schema: updateMeSchema }, patchMe);
}
