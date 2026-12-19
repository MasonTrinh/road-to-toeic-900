// /app/v1/me — see openapi.app.yaml.

import { handleGetMyProfile, handleUpdateMyPreferences } from '../../controllers/meController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';
import { updateMyPreferencesSchema } from '../../schemas/meSchema.js';

export async function registerAppMeRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.get('/me', handleGetMyProfile);
  app.patch('/me', { schema: updateMyPreferencesSchema }, handleUpdateMyPreferences);
}
