// /app/v1/customers: read the leaderboard (open), publish my score (signed in).

import { getLeaderboardRows } from '../services/customer/getLeaderboardRows.js';
import { publishLearnerScore } from '../services/customer/publishLearnerScore.js';

export async function handleGetLeaderboard(request) {
  const dependencies = request.server.dependencies;

  const rows = await getLeaderboardRows(dependencies);
  return { rows };
}

export async function handlePublishMyScore(request) {
  const dependencies = request.server.dependencies;
  const signedInLearner = request.caller;

  const score = await publishLearnerScore(dependencies, signedInLearner);
  return { score };
}
