// /app/v1/chicken — the angry chicken's help chat, for signed-in learners only.

import {
  handleAskChickenQuestion,
  handleDeleteChat,
  handleListChats,
  handleReadChat,
} from '../../controllers/chickenController.js';
import { authenticateSignedInLearner } from '../../middleware/authenticateSignedInLearner.js';
import { askChickenQuestionSchema, chatIdSchema } from '../../schemas/chickenSchema.js';

/**
 * Adds POST /app/v1/chicken/questions and the saved conversations under /app/v1/chicken/chats.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the route to
 * @returns {Promise<void>}
 */
export async function registerAppChickenRoutes(app) {
  app.addHook('preHandler', authenticateSignedInLearner);
  app.post('/chicken/questions', { schema: askChickenQuestionSchema }, handleAskChickenQuestion);
  app.get('/chicken/chats', handleListChats);
  app.get('/chicken/chats/:id', { schema: chatIdSchema }, handleReadChat);
  app.delete('/chicken/chats/:id', { schema: chatIdSchema }, handleDeleteChat);
}
