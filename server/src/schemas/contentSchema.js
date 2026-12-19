// Request shapes of the content routes. Fastify rejects anything else with 400 before the controller runs.

import {
  CONTENT_ID_PATTERN,
  VOCABULARY_FIND_TEXT_MAX_LENGTH,
  VOCABULARY_IDS_MAX,
  VOCABULARY_PAGE_SIZE_MAX,
} from '../rules/contentRules.js';

const slug = { type: 'string', pattern: CONTENT_ID_PATTERN };
const wordId = { type: 'string', pattern: CONTENT_ID_PATTERN };

export const getDayBundleSchema = { params: { type: 'object', required: ['slug'], properties: { slug } } };
export const getExamSchema = { params: { type: 'object', required: ['form'], properties: { form: slug } } };

export const getVocabularyPageSchema = {
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: { limit: { type: 'integer', minimum: 1, maximum: VOCABULARY_PAGE_SIZE_MAX }, after: wordId },
  },
};
// `ids=a&ids=b` → an array (a single `ids=a` is wrapped into one by Fastify's query coercion).
export const getVocabularyWordsByIdsSchema = {
  querystring: {
    type: 'object',
    required: ['ids'],
    additionalProperties: false,
    properties: { ids: { type: 'array', minItems: 1, maxItems: VOCABULARY_IDS_MAX, items: wordId } },
  },
};
export const findVocabularyWordSchema = {
  querystring: {
    type: 'object',
    required: ['text'],
    additionalProperties: false,
    properties: { text: { type: 'string', minLength: 1, maxLength: VOCABULARY_FIND_TEXT_MAX_LENGTH } },
  },
};
