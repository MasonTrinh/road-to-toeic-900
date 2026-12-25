'use client';

// Reads content (lessons and tests) through the API. Returns RAW data: assembling
// lessons and filtering valid tests is the job of features/, not of this file.
//
// Content is not bundled in the app or kept in git, because a bundle would expose answers,
// transcripts and tests to anyone who downloads the JS. Every function throws ApiError when
// the read fails (errors.js); "there is no such lesson" is the one answer that is not an error.

import { api } from '../client';

/**
 * The raw documents of one lesson: `{ day, <collection>: data, … }`, or null if this lesson
 * does not exist. Only collections listed in `allowed` are taken.
 */
export async function fetchDayFiles(slug, allowed) {
  try {
    const files = await api(`/days/${encodeURIComponent(slug)}/bundle`);
    return Object.fromEntries(Object.entries(files).filter(([name]) => name === 'day' || allowed.includes(name)));
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

/** Metadata of every lesson (no content), enough to build the navigation tree. */
export async function listDayMeta() {
  return (await api('/days')).days;
}

/**
 * Random questions of one TOEIC Part; new ones on every call.
 * @param {number} part - 1 to 7
 * @param {number} count - at least this many questions
 * @returns {Promise<object[]>} raw question sets, shaped as in a test document
 */
export async function fetchPracticeSets(part, count) {
  return (await api(`/practice-questions?part=${part}&count=${count}`)).sets;
}

/**
 * One raw test document.
 * @param {string} form - "2023-test-3"
 * @returns {Promise<object>} the paper; throws ApiError (404 when there is no such test)
 */
export async function fetchExamDoc(form) {
  return api(`/exams/${encodeURIComponent(form)}`);
}

/**
 * Every usable test without its questions, by test number.
 * @returns {Promise<object[]>} one summary per test (`usablePaperSummaries` in packages/shared/exam/paper.js)
 */
export async function fetchExamSummaries() {
  return (await api('/exam-summaries')).exams;
}
