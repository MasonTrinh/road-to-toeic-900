// The board, highest score first.

import { BOARD_SIZE } from '../../rules/leaderboard.rules.js';

export async function getTopCustomers({ customerRepository }) {
  return { rows: await customerRepository.topScores(BOARD_SIZE) };
}
