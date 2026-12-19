// /app/v1/customers — see openapi.app.yaml. The ranking of learners, built from the `customer` documents.
// (The signed-in learner's own profile is /app/v1/me, in meRoutes.js.)

import { publishMine, topCustomers } from '../../controllers/customerController.js';
import { authUser } from '../../middleware/authenticateSignedInLearner.js';

export async function appCustomerRoutes(app) {
  app.get('/customers/top', topCustomers);
  app.post('/customers/me/score', { preHandler: authUser }, publishMine);
}
