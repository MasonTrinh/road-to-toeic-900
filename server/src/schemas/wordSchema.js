// Request shapes of the word routes. Fastify rejects anything else with 400 before the controller runs.

import { LOOKUP_TEXT_MAX_LENGTH, SENT_SENTENCE_MAX_LENGTH, WORD_ID_PATTERN } from '../rules/wordRules.js';

const sentence = { type: 'string', maxLength: SENT_SENTENCE_MAX_LENGTH };
const text = { type: 'string', maxLength: LOOKUP_TEXT_MAX_LENGTH };

export const lookUpWordSchema = {
  body: { type: 'object', required: ['text'], properties: { text, sentence } },
};

export const savedWordIdSchema = {
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string', pattern: WORD_ID_PATTERN } } },
};

export const saveWordSchema = {
  ...savedWordIdSchema,
  body: { type: 'object', required: ['text'], properties: { text, sentence, entry: { type: 'object' } } },
};
