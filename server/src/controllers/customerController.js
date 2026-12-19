// /app/v1/customers: read the top of the ranking (open), publish my score (signed in).

import { getTopCustomers } from '../services/customer/getTopCustomers.js';
import { publishMyScore } from '../services/customer/publishMyScore.js';

export const topCustomers = async (request) => ({ rows: await getTopCustomers(request.server.deps) });
export const publishMine = async (request) => ({ score: await publishMyScore(request.server.deps, request.caller) });
