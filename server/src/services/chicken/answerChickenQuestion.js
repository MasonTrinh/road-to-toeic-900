// Help chat: distress first, then the limits, one AI call, then the exchange is saved. Nothing typed is logged, and
// an exchange answered as distress is never stored.

import {
  CHAT_QUESTIONS_PER_DAY,
  CHAT_QUESTIONS_PER_MINUTE,
  CHAT_SITE_QUESTIONS_PER_MINUTE,
  chatReplyFor,
  distressReply,
  learnerMinuteCounter,
  siteDayCounter,
  siteMinuteCounter,
} from '../../rules/chickenRules.js';
import { soundsDistressed } from '../../rules/distressRules.js';
import { httpError } from '../../utils/httpError.js';
import { saveChatExchange } from './saveChatExchange.js';

/**
 * Answers one help-chat question. A distress message is answered before the limits, so it never gets an error.
 * @param {Dependencies} dependencies - uses chatCounter, askGeminiToAnswerChatQuestion, chatRepository, now
 * @param {string} learnerId - the signed-in learner
 * @param {{ question: string, heat: number, isGentle?: boolean, chatId?: string | null }} chatRequest - what the
 *   caller sent
 * @param {{ error: Function }} log - the request's logger
 * @returns {Promise<ChatReply & { chatId: string | null }>} the reply and the conversation it is in (when nothing
 *   was saved, the chatId sent, or null); throws 400 for a blank question, 429 over a limit, 503 without Redis,
 *   502 or 504 when the AI fails or is slow
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 * @typedef {import('../../rules/chickenRules.js').ChatReply} ChatReply
 */
export async function answerChickenQuestion(dependencies, learnerId, chatRequest, log) {
  const { question, heat, isGentle = false, chatId = null } = chatRequest;
  const trimmedQuestion = question.trim();
  if (!trimmedQuestion) throw httpError(400, 'Ask something.');
  if (soundsDistressed(trimmedQuestion)) return { ...distressReply(), chatId };
  await recordQuestionWithinLimits(dependencies, learnerId);
  const aiAnswer = await dependencies.askGeminiToAnswerChatQuestion(trimmedQuestion);
  const reply = chatReplyFor(aiAnswer, { heat, isGentle });
  if (reply.kind === 'distress') return { ...reply, chatId };
  const savedChatId = await saveChatExchange(
    dependencies,
    { learnerId, chatId, question: trimmedQuestion, reply },
    log,
  );
  return { ...reply, chatId: savedChatId };
}

/**
 * Counts this question for the learner, the site's minute and the site's day, in that order, and refuses it at the
 * first limit it is over.
 * @param {Dependencies} dependencies - uses chatCounter, now
 * @param {string} learnerId - the signed-in learner
 * @returns {Promise<void>} throws 429 with a code, or 503 when the count cannot be kept
 */
async function recordQuestionWithinLimits({ chatCounter, now }, learnerId) {
  const askedAt = now();
  if ((await countOrClose(chatCounter, learnerMinuteCounter(learnerId, askedAt))) > CHAT_QUESTIONS_PER_MINUTE)
    throw limitReached('Too many questions. Try again in a minute.', 'chat_learner_minute_limit');
  if ((await countOrClose(chatCounter, siteMinuteCounter(askedAt))) > CHAT_SITE_QUESTIONS_PER_MINUTE)
    throw limitReached('The chat is busy. Try again in a minute.', 'chat_site_minute_limit');
  if ((await countOrClose(chatCounter, siteDayCounter(askedAt))) > CHAT_QUESTIONS_PER_DAY)
    throw limitReached('The chat is full for today. Try again tomorrow.', 'chat_site_day_limit');
}

/**
 * Adds one to a counter. A chat that cannot count stays closed, so it cannot use up the quota of word lookup.
 * @param {{ countOneMore: Function }} chatCounter - the Redis counter
 * @param {{ key: string, ttlSeconds: number }} counter - which count and how long it lives
 * @returns {Promise<number>} the new count; throws 503 when Redis fails or is not set up
 */
async function countOrClose(chatCounter, { key, ttlSeconds }) {
  try {
    return await chatCounter.countOneMore(key, ttlSeconds);
  } catch (error) {
    throw httpError(503, 'The chat is closed right now.', `chat counter failed: ${error.message}`);
  }
}

/**
 * The 429 of one of the chat's own limits.
 * @param {string} publicMessage - what the learner sees
 * @param {string} publicCode - which limit, for the web app
 * @returns {Error} the error to throw
 */
function limitReached(publicMessage, publicCode) {
  return Object.assign(httpError(429, publicMessage), { publicCode });
}
