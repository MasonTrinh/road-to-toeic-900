// The history list: the learner's latest conversations.

import { CHAT_HISTORY_LIMIT, chatHistoryRangeOf } from '../../rules/chatHistoryRules.js';

/**
 * The latest CHAT_HISTORY_LIMIT conversations of a learner, newest first (at most that many reads).
 * @param {Dependencies} dependencies - uses chatRepository
 * @param {string} learnerId - the signed-in learner
 * @returns {Promise<{ id: string, title: string, updatedAt: string }[]>}
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function listChatsOfLearner({ chatRepository }, learnerId) {
  return chatRepository.listChatDocumentsInRange({
    ...chatHistoryRangeOf(learnerId),
    limit: CHAT_HISTORY_LIMIT,
    fields: ['title', 'updatedAt'],
  });
}
