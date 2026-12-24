// What was said before in the learner's own conversation. Read on the server from the saved chat, so the browser cannot
// forge it. A read that fails or is slow never costs the learner the answer.

import { CHAT_CONTEXT_READ_TIME_LIMIT_MS, earlierExchangesOf, isChatOfLearner } from '../../rules/chatHistoryRules.js';
import { withTimeout } from '../../utils/withTimeout.js';

/**
 * The latest exchanges of the conversation asked in (one read).
 * @param {Dependencies} dependencies - uses chatRepository
 * @param {{ learnerId: string, chatId: string | null }} conversation - who asks, and where
 * @param {{ error: Function }} log - the request's logger; gets no text of the chat
 * @returns {Promise<{ learner: string, chicken: string }[]>} [] for a new chat, one that is gone or another learner's,
 *   and when the read fails or takes over CHAT_CONTEXT_READ_TIME_LIMIT_MS
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function readEarlierExchanges({ chatRepository }, { learnerId, chatId }, log) {
  if (!chatId) return [];
  try {
    const chatDocument = await withTimeout(chatRepository.readChatDocument(chatId), CHAT_CONTEXT_READ_TIME_LIMIT_MS);
    return isChatOfLearner(chatDocument, learnerId) ? earlierExchangesOf(chatDocument) : [];
  } catch (error) {
    // The name and code only, as for a failed save.
    log.error({ errorName: error.name, errorCode: error.code, chatId }, 'chat context not read');
    return [];
  }
}
