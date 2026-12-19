// The ranking: the customers with the highest score. This is where "top by score" is decided; the repository
// only runs the query. Only the public fields leave the server (no preferences).

import { LEADERBOARD_ROW_COUNT } from '../../rules/leaderboardRules.js';

/**
 * The ranking: the LEADERBOARD_ROW_COUNT customers with the highest score. Only public fields leave the server.
 * @param {Dependencies} dependencies - uses customerRepository
 * @returns {Promise<{ uid: string, name: string, photo: string | null, score: number }[]>} best score first
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getLeaderboardRows({ customerRepository }) {
  const customers = await customerRepository.listCustomerDocumentsSortedBy({
    orderBy: 'score',
    direction: 'desc',
    limit: LEADERBOARD_ROW_COUNT,
  });
  return customers.map(({ uid, name, photo, score }) => ({ uid, name, photo, score }));
}
