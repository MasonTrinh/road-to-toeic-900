// Request shape of the practice route. Fastify rejects anything else with 400 before the controller runs.

import { PRACTICE_PART_MAX, PRACTICE_PART_MIN, PRACTICE_QUESTIONS_MAX } from '../rules/practiceRules.js';

export const drawPracticeQuestionsSchema = {
  querystring: {
    type: 'object',
    required: ['part', 'count'],
    additionalProperties: false,
    properties: {
      part: { type: 'integer', minimum: PRACTICE_PART_MIN, maximum: PRACTICE_PART_MAX },
      count: { type: 'integer', minimum: 1, maximum: PRACTICE_QUESTIONS_MAX },
    },
  },
};
