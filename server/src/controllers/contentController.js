// /app/v1 content: lessons, tests and vocabulary words. Same for everyone, so no sign-in.

import { getDayBundle } from '../services/content/getDayBundle.js';
import { getDays } from '../services/content/getDays.js';
import { getExam, getExams } from '../services/content/getExams.js';
import { findVocabularyWord, getVocabularyByIds, getVocabularyPage } from '../services/content/getVocabulary.js';

export const listDays = async (request) => ({ days: await getDays(request.server.deps) });
export const dayBundle = async (request) => getDayBundle(request.server.deps, request.params.slug);
export const listExams = async (request) => ({ exams: await getExams(request.server.deps) });
export const oneExam = async (request) => getExam(request.server.deps, request.params.form);
export const vocabularyPage = async (request) => getVocabularyPage(request.server.deps, request.query);
export const vocabularyByIds = async (request) => ({
  words: await getVocabularyByIds(request.server.deps, request.query.ids),
});
export const vocabularyFind = async (request) => ({
  word: await findVocabularyWord(request.server.deps, request.query.text),
});
