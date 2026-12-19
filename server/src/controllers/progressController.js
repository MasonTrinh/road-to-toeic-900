// /app/v1/progress: sync of the signed-in learner's progress.

import { pullProgressChanges } from '../services/progress/pullProgressChanges.js';
import { pushProgressChanges } from '../services/progress/pushProgressChanges.js';

export async function handlePullProgressChanges(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const { since, limit, page } = request.query;

  return pullProgressChanges(dependencies, learnerId, { since, limit, page });
}

export async function handlePushProgressChanges(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const documentWrites = request.body.writes;

  const written = await pushProgressChanges(dependencies, learnerId, documentWrites);
  return { written };
}
