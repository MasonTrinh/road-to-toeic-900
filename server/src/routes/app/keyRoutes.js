// /app/v1/keys — see openapi.app.yaml.

import { handleGetOrCreateMyExtensionKey, handleResetMyExtensionKey } from '../../controllers/keyController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';

export async function registerAppKeyRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.post('/keys', handleGetOrCreateMyExtensionKey);
  app.post('/keys/reset', handleResetMyExtensionKey);
}
