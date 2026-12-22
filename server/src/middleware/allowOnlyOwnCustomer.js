// /app/v1/customers/{customerId}: the id in the URL says whose data, the token says who is asking. They must match.

import { httpError } from '../utils/httpError.js';

/**
 * `preHandler` that runs after authenticateSignedInLearner: lets a learner reach their own customer only.
 * @param {import('fastify').FastifyRequest} request - `params.customerId`; `caller.learnerId` comes from the verified token
 * @returns {Promise<void>} throws 403 when the two ids differ, whether or not that customer exists
 */
export async function allowOnlyOwnCustomer(request) {
  if (request.params.customerId !== request.caller.learnerId)
    throw httpError(403, 'You can only use your own customer.');
}
