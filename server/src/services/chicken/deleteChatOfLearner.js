// Deleting a saved conversation.

import { readChatOfLearner } from './readChatOfLearner.js';

/**
 * Deletes a conversation the learner owns.
 * @param {Dependencies} dependencies - uses chatRepository
 * @param {string} learnerId - the signed-in learner
 * @param {string} chatId - the conversation
 * @returns {Promise<void>} throws 404 when it is not the learner's
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function deleteChatOfLearner(dependencies, learnerId, chatId) {
  await readChatOfLearner(dependencies, learnerId, chatId);
  await dependencies.chatRepository.deleteChatDocument(chatId);
}
