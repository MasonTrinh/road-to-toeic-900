// /app/v1 practice by Part. Same questions for everyone, so no sign-in.

import { drawPracticeRound } from '../services/practice/drawPracticeRound.js';

/**
 * GET /app/v1/practice-questions: random questions of one TOEIC Part, new ones on every call.
 * @param {import('fastify').FastifyRequest} request - `query.part` (1-7) and `query.count` (1-20)
 * @param {import('fastify').FastifyReply} reply - told not to cache, or the next round would be the same
 * @returns {Promise<{ sets: object[] }>} question sets, shaped as in a test paper
 */
export async function handleDrawPracticeQuestions(request, reply) {
  const dependencies = request.server.dependencies;
  const { part, count } = request.query;

  const sets = await drawPracticeRound(dependencies, { part, count });
  reply.header('Cache-Control', 'no-store');
  return { sets };
}
