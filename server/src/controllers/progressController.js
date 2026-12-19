// /app/v1/progress: sync of the signed-in learner's progress.

import { pullChanges } from '../services/progress/pullProgressChanges.js';
import { pushChanges } from '../services/progress/pushProgressChanges.js';

export async function changes(request) {
  return pullChanges(request.server.deps, request.caller.uid, request.query);
}

export async function batch(request) {
  const written = await pushChanges(request.server.deps, request.caller.uid, request.body.writes);
  return { written };
}
