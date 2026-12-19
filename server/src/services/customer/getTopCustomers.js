// The ranking: the customers with the highest score. This is where "top by score" is decided; the repository
// only runs the query. Only the public fields leave the server (no preferences).

import { BOARD_SIZE } from '../../rules/leaderboard.rules.js';

export async function getTopCustomers({ customerRepository }) {
  const customers = await customerRepository.list({ orderBy: 'score', direction: 'desc', limit: BOARD_SIZE });
  return { rows: customers.map(({ uid, name, photo, score }) => ({ uid, name, photo, score })) };
}
