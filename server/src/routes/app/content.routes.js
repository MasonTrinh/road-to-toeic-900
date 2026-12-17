// /app/v1 content — see openapi.app.yaml. Open to everyone, with ETag and a short cache.

import { dayBundle, listDays, listExams, oneExam, vocabularyIndex, vocabularyPhases } from '../../controllers/content.controller.js';
import { cacheHeaders } from '../../middleware/cacheHeaders.js';
import { formSchema, phaseSchema, slugSchema } from '../../schemas/content.schema.js';

export async function appContentRoutes(app) {
  app.addHook('onSend', cacheHeaders);
  app.get('/days', listDays);
  app.get('/days/:slug/bundle', { schema: slugSchema }, dayBundle);
  app.get('/exams', listExams);
  app.get('/exams/:form', { schema: formSchema }, oneExam);
  app.get('/vocabulary/phases', vocabularyPhases);
  app.get('/vocabulary/index/:phase', { schema: phaseSchema }, vocabularyIndex);
}
