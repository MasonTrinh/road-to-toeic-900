// /app/v1/keys — see openapi.app.yaml.

import { getMyKey, resetMyKey } from '../../controllers/keyController.js';
import { authUser } from '../../middleware/authenticateSignedInLearner.js';

export async function appKeyRoutes(app) {
  app.addHook('preHandler', authUser);
  app.post('/keys', getMyKey);
  app.post('/keys/reset', resetMyKey);
}
