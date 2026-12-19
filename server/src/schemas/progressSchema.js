// Request shapes of the progress sync. Fastify rejects anything else with 400 before the controller runs.

import {
  COLLECTIONS,
  CURSOR_PATTERN,
  ITEM_ID_PATTERN,
  MAX_WRITES_PER_REQUEST,
  PAGE_LIMIT_MAX,
  TOKEN_PATTERN,
} from '../rules/progressRules.js';

export const pullProgressChangesSchema = {
  querystring: {
    type: 'object',
    properties: {
      since: { type: 'string', pattern: CURSOR_PATTERN },
      limit: { type: 'integer', minimum: 1, maximum: PAGE_LIMIT_MAX },
      page: { type: 'string', pattern: TOKEN_PATTERN },
    },
  },
};

export const pushProgressChangesSchema = {
  body: {
    type: 'object',
    required: ['writes'],
    properties: {
      writes: {
        type: 'array',
        maxItems: MAX_WRITES_PER_REQUEST,
        items: {
          type: 'object',
          required: ['collection', 'id', 'data'],
          properties: {
            collection: { type: 'string', enum: COLLECTIONS },
            id: { type: 'string', pattern: ITEM_ID_PATTERN },
            data: { type: 'object' },
          },
        },
      },
    },
  },
};
