// /app/v1 content: lessons, tests and vocabulary words. Same for everyone, so no sign-in.

import { findVocabularyWordBySpelling } from '../services/content/findVocabularyWordBySpelling.js';
import { getDayBundleBySlug } from '../services/content/getDayBundleBySlug.js';
import { getExamByForm } from '../services/content/getExamByForm.js';
import { getVocabularyPage } from '../services/content/getVocabularyPage.js';
import { getVocabularyWordsByIds } from '../services/content/getVocabularyWordsByIds.js';
import { listAllDays } from '../services/content/listAllDays.js';
import { listAllExams } from '../services/content/listAllExams.js';
import { listExamSummaries } from '../services/content/listExamSummaries.js';

/**
 * GET /app/v1/days: the metadata of every lesson, for the navigation tree.
 * @param {import('fastify').FastifyRequest} request - needs nothing from the request
 * @returns {Promise<{ days: object[] }>} `{ days }`, one entry per lesson (slug, title, counts…)
 */
export async function handleListDays(request) {
  const dependencies = request.server.dependencies;

  const days = await listAllDays(dependencies);
  return { days };
}

/**
 * GET /app/v1/days/:slug/bundle: the whole content of one lesson.
 * @param {import('fastify').FastifyRequest} request - `params.slug` is the lesson slug, e.g. "day-3"
 * @returns {Promise<object>} `{ day, <collection>: data, … }`; 404 when no lesson has that slug
 */
export async function handleGetDayBundle(request) {
  const dependencies = request.server.dependencies;
  const daySlug = request.params.slug;

  return getDayBundleBySlug(dependencies, daySlug);
}

/**
 * GET /app/v1/exam-summaries: every usable test without its questions, for the exam room's list.
 * @param {import('fastify').FastifyRequest} request - needs nothing from the request
 * @returns {Promise<{ exams: object[] }>} `{ exams }`, one summary per test
 */
export async function handleListExamSummaries(request) {
  const dependencies = request.server.dependencies;

  const exams = await listExamSummaries(dependencies);
  return { exams };
}

/**
 * GET /app/v1/exams: every full test paper (over 5 MB). Only web builds from before /exam-summaries call it.
 * @param {import('fastify').FastifyRequest} request - needs nothing from the request
 * @returns {Promise<{ exams: object[] }>} `{ exams }`
 */
export async function handleListExams(request) {
  const dependencies = request.server.dependencies;

  const exams = await listAllExams(dependencies);
  return { exams };
}

/**
 * GET /app/v1/exams/:form: one test paper.
 * @param {import('fastify').FastifyRequest} request - `params.form` is the paper's form id, e.g. "ets-1"
 * @returns {Promise<object>} the paper document; 404 when no paper has that form
 */
export async function handleGetExam(request) {
  const dependencies = request.server.dependencies;
  const examForm = request.params.form;

  return getExamByForm(dependencies, examForm);
}

/**
 * GET /app/v1/vocabulary: one page of lesson words in id order.
 * @param {import('fastify').FastifyRequest} request - `query.limit` (1–100, default 50) and `query.after` (the `next` of the previous page)
 * @returns {Promise<{ words: object[], next: string | null }>} the words and the id to ask after; `next` null on the last page
 */
export async function handleGetVocabularyPage(request) {
  const dependencies = request.server.dependencies;
  const { limit, after } = request.query;

  return getVocabularyPage(dependencies, { limit, after });
}

/**
 * GET /app/v1/vocabulary/by-ids: the lesson words with these ids.
 * @param {import('fastify').FastifyRequest} request - `query.ids` is an array of 1–50 word ids
 * @returns {Promise<{ words: object[] }>} the words that exist, in the order asked
 */
export async function handleGetVocabularyWordsByIds(request) {
  const dependencies = request.server.dependencies;
  const wordIds = request.query.ids;

  const words = await getVocabularyWordsByIds(dependencies, wordIds);
  return { words };
}

/**
 * GET /app/v1/vocabulary/find: the lesson word spelled like a text.
 * @param {import('fastify').FastifyRequest} request - `query.text` is the spelling (1–60 characters)
 * @returns {Promise<{ word: object | null }>} the word, or null when no lesson has it
 */
export async function handleFindVocabularyWord(request) {
  const dependencies = request.server.dependencies;
  const spelling = request.query.text;

  const word = await findVocabularyWordBySpelling(dependencies, spelling);
  return { word };
}
