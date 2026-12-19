// Request shapes of the word routes. Fastify rejects anything else with 400 before the controller runs.

import { WORD_ID_PATTERN } from '../rules/wordRules.js';

const sentence = { type: 'string', maxLength: 2000 }; // cut to MAX_SENTENCE by the word services (sentenceToExplainIn)
const text = { type: 'string', maxLength: 200 };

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
