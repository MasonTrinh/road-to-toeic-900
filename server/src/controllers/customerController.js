// /app/v1/customers: read the top of the ranking (open), publish my score (signed in).

import { getTopCustomers } from '../services/customer/getLeaderboardRows.js';
import { publishMyScore } from '../services/customer/publishLearnerScore.js';

export async function topCustomers(request) {
  const rows = await getTopCustomers(request.server.deps);
  return { rows };
}

export async function publishMine(request) {
  const score = await publishMyScore(request.server.deps, request.caller);
  return { score };
}
