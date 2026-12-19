import {
  COLLECTIONS,
  CURSOR_PATTERN,
  ITEM_ID_PATTERN,
  MAX_WRITES,
  PAGE_LIMIT_MAX,
  TOKEN_PATTERN,
} from '../rules/progressRules.js';

export const changesSchema = {
  querystring: {
    type: 'object',
    properties: {
      since: { type: 'string', pattern: CURSOR_PATTERN },
      limit: { type: 'integer', minimum: 1, maximum: PAGE_LIMIT_MAX },
      page: { type: 'string', pattern: TOKEN_PATTERN },
    },
  },
};

export const batchSchema = {
  body: {
    type: 'object',
    required: ['writes'],
    properties: {
      writes: {
        type: 'array',
        maxItems: MAX_WRITES,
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
