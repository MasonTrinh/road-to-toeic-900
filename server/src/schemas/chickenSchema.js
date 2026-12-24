// Request shape of the help chat. Fastify rejects anything else with 400 before the controller runs.

import { CHAT_ID_PATTERN } from '../rules/chatHistoryRules.js';
import { CHAT_HEATS, CHAT_QUESTION_MAX_LENGTH } from '../rules/chickenRules.js';

export const askChickenQuestionSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['question', 'heat'],
    properties: {
      question: { type: 'string', minLength: 1, maxLength: CHAT_QUESTION_MAX_LENGTH },
      heat: { type: 'integer', enum: CHAT_HEATS },
      isGentle: { type: 'boolean' },
      chatId: { type: 'string', nullable: true, pattern: CHAT_ID_PATTERN },
    },
  },
};

export const chatIdSchema = {
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string', pattern: CHAT_ID_PATTERN } } },
};
