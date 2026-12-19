// /app/v1/progress: sync of the signed-in learner's progress.

import { pullProgressChanges } from '../services/progress/pullProgressChanges.js';
import { pushProgressChanges } from '../services/progress/pushProgressChanges.js';

/**
 * GET /app/v1/progress/changes: the learner's progress changed since a cursor, whole or one page.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `query.since` (cursor), `query.limit` (page size), `query.page` (page token)
 * @returns {Promise<object>} `{ state, cursor }`, or with `limit` `{ state, more, page | cursor }`
 */
export async function handlePullProgressChanges(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const { since, limit, page } = request.query;

  return pullProgressChanges(dependencies, learnerId, { since, limit, page });
}

/**
 * POST /app/v1/progress/batch: writes progress docs the web computed.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `body.writes` is `[{ collection, id, data }]` (at most 400)
 * @returns {Promise<{ written: number }>} how many docs were written
 */
export async function handlePushProgressChanges(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const documentWrites = request.body.writes;

  const written = await pushProgressChanges(dependencies, learnerId, documentWrites);
  return { written };
}
