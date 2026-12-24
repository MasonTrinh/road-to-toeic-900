// Help chat of the angry chicken: read the request, call the service, answer.

import { answerChickenQuestion } from '../services/chicken/answerChickenQuestion.js';
import { deleteChatOfLearner } from '../services/chicken/deleteChatOfLearner.js';
import { listChatsOfLearner } from '../services/chicken/listChatsOfLearner.js';
import { readChatOfLearner } from '../services/chicken/readChatOfLearner.js';

/**
 * POST /chicken/questions: one help-chat question of a signed-in learner.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `body` is
 *   `{ question, heat, isGentle?, chatId? }`; `log` is the request's logger
 * @returns {Promise<{ kind: string, opener: string, answer: string, isGentle: boolean, suggestions: string[],
 *   chatId: string | null }>}
 */
export async function handleAskChickenQuestion(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const { question, heat, isGentle, chatId } = request.body;
  const requestLog = request.log;

  return answerChickenQuestion(dependencies, learnerId, { question, heat, isGentle, chatId }, requestLog);
}

/**
 * GET /chicken/chats: the learner's latest conversations.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`
 * @returns {Promise<{ chats: { id: string, title: string, updatedAt: string }[] }>} newest first
 */
export async function handleListChats(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const chats = await listChatsOfLearner(dependencies, learnerId);
  return { chats };
}

/**
 * GET /chicken/chats/:id: one saved conversation.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `params.id`
 * @returns {Promise<{ id: string, messages: object[] }>} `{ question, kind, opener, answer }` each, oldest first
 */
export async function handleReadChat(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const chatId = request.params.id;

  const { messages } = await readChatOfLearner(dependencies, learnerId, chatId);
  return { id: chatId, messages };
}

/**
 * DELETE /chicken/chats/:id.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `params.id`
 * @param {import('fastify').FastifyReply} reply - sends 204
 * @returns {Promise<import('fastify').FastifyReply>} the sent reply
 */
export async function handleDeleteChat(request, reply) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const chatId = request.params.id;

  await deleteChatOfLearner(dependencies, learnerId, chatId);
  return reply.code(204).send();
}
