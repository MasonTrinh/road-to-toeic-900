// /app/v1/leaderboard: read the board (open), publish my score (signed in).

import { getLeaderboard } from '../services/leaderboard/getLeaderboard.js';
import { publishMyScore } from '../services/leaderboard/publishMyScore.js';

export const board = async (request) => getLeaderboard(request.server.deps);
export const publishMine = async (request) => publishMyScore(request.server.deps, request.caller);
