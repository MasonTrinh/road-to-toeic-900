// Saves one question and its reply. A save that fails or is slow never costs the learner the answer.

import { CHAT_SAVE_TIME_LIMIT_MS, chatDocumentWithExchange, isChatOfLearner } from '../../rules/chatHistoryRules.js';
import { withTimeout } from '../../utils/withTimeout.js';

/**
 * Without a chatId, starts a new conversation. With one, adds the exchange to it and nothing else: when it is gone
 * (deleted while the answer was on its way) or is another learner's, nothing is saved.
 * @param {Dependencies} dependencies - uses chatRepository, now
 * @param {{ learnerId: string, chatId: string | null, question: string, reply: ChatReply }} saved - what to keep
 * @param {{ error: Function }} log - the request's logger; gets no text of the chat
 * @returns {Promise<string | null>} the conversation saved in, or null when there is none to continue; when the save
 *   fails or takes over CHAT_SAVE_TIME_LIMIT_MS, the id the caller sent, or null (it may still land later: the
 *   transaction then writes only into a conversation that exists, and a late new one just shows in the history)
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 * @typedef {import('../../rules/chickenRules.js').ChatReply} ChatReply
 */
export async function saveChatExchange(dependencies, saved, log) {
  const { chatId } = saved;
  try {
    return await withTimeout(writeExchange(dependencies, saved), CHAT_SAVE_TIME_LIMIT_MS);
  } catch (error) {
    // The name and code only: a Firestore error message can quote what was being written.
    log.error({ errorName: error.name, errorCode: error.code, chatId }, 'chat not saved');
    return chatId;
  }
}

/**
 * The write itself: a new conversation without a chatId, else the exchange added to the learner's own one.
 * @param {Dependencies} dependencies - uses chatRepository, now
 * @param {{ learnerId: string, chatId: string | null, question: string, reply: ChatReply }} saved - what to keep
 * @returns {Promise<string | null>} the conversation written, or null when chatId is gone or another learner's
 */
async function writeExchange({ chatRepository, now }, { learnerId, chatId, question, reply }) {
  const added = { learnerId, question, reply, now: now() };
  if (!chatId) return chatRepository.createChatDocument(chatDocumentWithExchange(null, added));
  const isAdded = await chatRepository.updateChatDocument(chatId, (current) =>
    isChatOfLearner(current, learnerId) ? chatDocumentWithExchange(current, added) : null,
  );
  return isAdded ? chatId : null;
}
