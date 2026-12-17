// /app/v1 content: lessons, tests and vocabulary indexes. Same for everyone, so no sign-in.

import { getDayBundle } from '../services/content/getDayBundle.js';
import { getDays } from '../services/content/getDays.js';
import { getExam, getExams } from '../services/content/getExams.js';
import { getVocabularyIndex, getVocabularyPhases } from '../services/content/getVocabulary.js';

export const listDays = async (request) => ({ days: await getDays(request.server.deps) });
export const dayBundle = async (request) => getDayBundle(request.server.deps, request.params.slug);
export const listExams = async (request) => ({ exams: await getExams(request.server.deps) });
export const oneExam = async (request) => getExam(request.server.deps, request.params.form);
export const vocabularyPhases = async (request) => ({ phases: await getVocabularyPhases(request.server.deps) });
export const vocabularyIndex = async (request) => ({ words: await getVocabularyIndex(request.server.deps, request.params.phase) });
