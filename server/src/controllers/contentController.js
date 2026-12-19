// /app/v1 content: lessons, tests and vocabulary words. Same for everyone, so no sign-in.

import { getDayBundle } from '../services/content/getDayBundleBySlug.js';
import { getDays } from '../services/content/listAllDays.js';
import { getExam, getExams } from '../services/content/listAllExams.js';
import { findVocabularyWord, getVocabularyByIds, getVocabularyPage } from '../services/content/getVocabularyPage.js';

export async function listDays(request) {
  const days = await getDays(request.server.deps);
  return { days };
}

export async function dayBundle(request) {
  return getDayBundle(request.server.deps, request.params.slug);
}

export async function listExams(request) {
  const exams = await getExams(request.server.deps);
  return { exams };
}

export async function oneExam(request) {
  return getExam(request.server.deps, request.params.form);
}

export async function vocabularyPage(request) {
  return getVocabularyPage(request.server.deps, request.query);
}

export async function vocabularyByIds(request) {
  const words = await getVocabularyByIds(request.server.deps, request.query.ids);
  return { words };
}

export async function vocabularyFind(request) {
  const word = await findVocabularyWord(request.server.deps, request.query.text);
  return { word };
}
