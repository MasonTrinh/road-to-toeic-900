// /app/v1 content — see openapi.app.yaml. Open to everyone, with ETag and a short cache.

import {
  handleFindVocabularyWord,
  handleGetDayBundle,
  handleGetExam,
  handleGetVocabularyPage,
  handleGetVocabularyWordsByIds,
  handleListDays,
  handleListExams,
  handleListExamSummaries,
} from '../../controllers/contentController.js';
import { addContentCacheHeaders } from '../../middleware/addContentCacheHeaders.js';
import {
  getExamSchema,
  getDayBundleSchema,
  getVocabularyWordsByIdsSchema,
  findVocabularyWordSchema,
  getVocabularyPageSchema,
} from '../../schemas/contentSchema.js';

/**
 * Adds the /app/v1 content routes (lessons, tests, vocabulary), with ETag and short cache headers.
 * @param {import('fastify').FastifyInstance} app - the Fastify instance (or plugin scope) to add the routes to
 * @returns {Promise<void>}
 */
export async function registerAppContentRoutes(app) {
  app.addHook('onSend', addContentCacheHeaders);
  app.get('/days', handleListDays);
  app.get('/days/:slug/bundle', { schema: getDayBundleSchema }, handleGetDayBundle);
  app.get('/exam-summaries', handleListExamSummaries);
  app.get('/exams', handleListExams);
  app.get('/exams/:form', { schema: getExamSchema }, handleGetExam);
  app.get('/vocabulary', { schema: getVocabularyPageSchema }, handleGetVocabularyPage);
  app.get('/vocabulary/by-ids', { schema: getVocabularyWordsByIdsSchema }, handleGetVocabularyWordsByIds);
  app.get('/vocabulary/find', { schema: findVocabularyWordSchema }, handleFindVocabularyWord);
}
