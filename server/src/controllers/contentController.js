// /app/v1 content: lessons, tests and vocabulary words. Same for everyone, so no sign-in.

import { findVocabularyWordBySpelling } from '../services/content/findVocabularyWordBySpelling.js';
import { getDayBundleBySlug } from '../services/content/getDayBundleBySlug.js';
import { getExamByForm } from '../services/content/getExamByForm.js';
import { getVocabularyPage } from '../services/content/getVocabularyPage.js';
import { getVocabularyWordsByIds } from '../services/content/getVocabularyWordsByIds.js';
import { listAllDays } from '../services/content/listAllDays.js';
import { listAllExams } from '../services/content/listAllExams.js';

export async function handleListDays(request) {
  const dependencies = request.server.dependencies;

  const days = await listAllDays(dependencies);
  return { days };
}

export async function handleGetDayBundle(request) {
  const dependencies = request.server.dependencies;
  const daySlug = request.params.slug;

  return getDayBundleBySlug(dependencies, daySlug);
}

export async function handleListExams(request) {
  const dependencies = request.server.dependencies;

  const exams = await listAllExams(dependencies);
  return { exams };
}

export async function handleGetExam(request) {
  const dependencies = request.server.dependencies;
  const examForm = request.params.form;

  return getExamByForm(dependencies, examForm);
}

export async function handleGetVocabularyPage(request) {
  const dependencies = request.server.dependencies;
  const { limit, after } = request.query;

  return getVocabularyPage(dependencies, { limit, after });
}

export async function handleGetVocabularyWordsByIds(request) {
  const dependencies = request.server.dependencies;
  const wordIds = request.query.ids;

  const words = await getVocabularyWordsByIds(dependencies, wordIds);
  return { words };
}

export async function handleFindVocabularyWord(request) {
  const dependencies = request.server.dependencies;
  const spelling = request.query.text;

  const word = await findVocabularyWordBySpelling(dependencies, spelling);
  return { word };
}
