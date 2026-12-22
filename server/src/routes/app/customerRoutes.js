// /app/v1/customers — see openapi.app.yaml. The ranking of learners (open), and one learner's own profile,
// preferences and score (signed in, own id only).

import {
  handleGetCustomer,
  handleGetLeaderboard,
  handlePublishCustomerScore,
  handleUpdateCustomerPreferences,
} from '../../controllers/customerController.js';
import { allowOnlyOwnCustomer } from '../../middleware/allowOnlyOwnCustomer.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';
import { updateCustomerPreferencesSchema } from '../../schemas/customerSchema.js';

/**
 * Adds /app/v1/customers: the open leaderboard, and the signed-in learner's own profile, preferences and score.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppCustomerRoutes(app) {
  const preHandler = [authenticateSignedInLearner, allowOnlyOwnCustomer];

  app.get('/customers/top', handleGetLeaderboard);
  app.get('/customers/:customerId', { preHandler }, handleGetCustomer);
  app.patch(
    '/customers/:customerId',
    { preHandler, schema: updateCustomerPreferencesSchema },
    handleUpdateCustomerPreferences,
  );
  app.post('/customers/:customerId/score', { preHandler }, handlePublishCustomerScore);
}
