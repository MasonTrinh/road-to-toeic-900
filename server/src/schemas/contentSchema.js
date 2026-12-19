import { VOCABULARY_IDS_MAX } from '../rules/contentRules.js';

// Path parameters of the content routes. Ids are plain slugs: no slashes, so they cannot reach another collection.

const slug = { type: 'string', pattern: '^[A-Za-z0-9_-]{1,100}$' };

export const slugSchema = { params: { type: 'object', required: ['slug'], properties: { slug } } };
export const formSchema = { params: { type: 'object', required: ['form'], properties: { form: slug } } };

const wordId = { type: 'string', pattern: '^[A-Za-z0-9_-]{1,100}$' };

export const vocabularyPageSchema = {
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: { limit: { type: 'integer', minimum: 1, maximum: 100 }, after: wordId },
  },
};
// `ids=a&ids=b` → an array (a single `ids=a` is wrapped into one by Fastify's query coercion).
export const vocabularyByIdsSchema = {
  querystring: {
    type: 'object',
    required: ['ids'],
    additionalProperties: false,
    properties: { ids: { type: 'array', minItems: 1, maxItems: VOCABULARY_IDS_MAX, items: wordId } },
  },
};
export const vocabularyFindSchema = {
  querystring: {
    type: 'object',
    required: ['text'],
    additionalProperties: false,
    properties: { text: { type: 'string', minLength: 1, maxLength: 60 } },
  },
};
