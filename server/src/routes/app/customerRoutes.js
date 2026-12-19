// /app/v1/customers — see openapi.app.yaml. The ranking of learners, built from the `customer` documents.
// (The signed-in learner's own profile is /app/v1/me, in meRoutes.js.)

import { handleGetLeaderboard, handlePublishMyScore } from '../../controllers/customerController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';

export async function registerAppCustomerRoutes(app) {
  app.get('/customers/top', handleGetLeaderboard);
  app.post('/customers/me/score', { preHandler: authenticateSignedInLearner }, handlePublishMyScore);
}
