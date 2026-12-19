// /app/v1/customers — see openapi.app.yaml. The ranking of learners, built from the `customer` documents.
// (The signed-in learner's own profile is /app/v1/me, in me.routes.js.)

import { publishMine, topCustomers } from '../../controllers/customer.controller.js';
import { authUser } from '../../middleware/authUser.js';

export async function appCustomerRoutes(app) {
  app.get('/customers/top', topCustomers);
  app.post('/customers/me/score', { preHandler: authUser }, publishMine);
}
