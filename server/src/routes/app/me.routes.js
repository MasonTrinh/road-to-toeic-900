// /app/v1/me — see openapi.app.yaml.

import { patchMe, readMe } from '../../controllers/me.controller.js';
import { authUser } from '../../middleware/authUser.js';
import { updateMeSchema } from '../../schemas/me.schema.js';

export async function appMeRoutes(app) {
  app.addHook('preHandler', authUser);
  app.get('/me', readMe);
  app.patch('/me', { schema: updateMeSchema }, patchMe);
}
