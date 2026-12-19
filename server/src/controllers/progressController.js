// /app/v1/progress: sync of the signed-in learner's progress.

import { pullChanges } from '../services/progress/pullChanges.js';
import { pushChanges } from '../services/progress/pushChanges.js';

export const changes = async (request) => pullChanges(request.server.deps, request.caller.uid, request.query);
export const batch = async (request) => ({
  written: await pushChanges(request.server.deps, request.caller.uid, request.body.writes),
});
