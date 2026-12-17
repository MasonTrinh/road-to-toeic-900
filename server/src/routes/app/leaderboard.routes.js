// /app/v1/leaderboard — see openapi.app.yaml.

import { board, publishMine } from '../../controllers/leaderboard.controller.js';
import { authUser } from '../../middleware/authUser.js';

export async function appLeaderboardRoutes(app) {
  app.get('/leaderboard', board);
  app.post('/leaderboard/me', { preHandler: authUser }, publishMine);
}
