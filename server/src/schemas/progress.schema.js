import { COLLECTIONS, CURSOR_PATTERN, ITEM_ID_PATTERN, MAX_WRITES } from '../rules/progress.rules.js';

export const changesSchema = {
  querystring: { type: 'object', properties: { since: { type: 'string', pattern: CURSOR_PATTERN } } },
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
