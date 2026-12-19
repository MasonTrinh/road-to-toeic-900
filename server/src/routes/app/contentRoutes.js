// /app/v1 content — see openapi.app.yaml. Open to everyone, with ETag and a short cache.

import {
  dayBundle,
  listDays,
  listExams,
  oneExam,
  vocabularyByIds,
  vocabularyFind,
  vocabularyPage,
} from '../../controllers/contentController.js';
import { cacheHeaders } from '../../middleware/addContentCacheHeaders.js';
import {
  formSchema,
  slugSchema,
  vocabularyByIdsSchema,
  vocabularyFindSchema,
  vocabularyPageSchema,
} from '../../schemas/contentSchema.js';

export async function appContentRoutes(app) {
  app.addHook('onSend', cacheHeaders);
  app.get('/days', listDays);
  app.get('/days/:slug/bundle', { schema: slugSchema }, dayBundle);
  app.get('/exams', listExams);
  app.get('/exams/:form', { schema: formSchema }, oneExam);
  app.get('/vocabulary', { schema: vocabularyPageSchema }, vocabularyPage);
  app.get('/vocabulary/by-ids', { schema: vocabularyByIdsSchema }, vocabularyByIds);
  app.get('/vocabulary/find', { schema: vocabularyFindSchema }, vocabularyFind);
}
