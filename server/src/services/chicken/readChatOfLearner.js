// One saved conversation of the learner.

import { isChatOfLearner } from '../../rules/chatHistoryRules.js';
import { httpError } from '../../utils/httpError.js';

/**
 * A conversation the learner owns. Someone else's answers like a missing one, so ids tell nothing.
 * @param {Dependencies} dependencies - uses chatRepository
 * @param {string} learnerId - the signed-in learner
 * @param {string} chatId - the conversation
 * @returns {Promise<object>} the stored document; throws 404
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function readChatOfLearner({ chatRepository }, learnerId, chatId) {
  const chatDocument = await chatRepository.readChatDocument(chatId);
  if (!isChatOfLearner(chatDocument, learnerId)) throw httpError(404, 'Conversation not found.');
  return chatDocument;
}
