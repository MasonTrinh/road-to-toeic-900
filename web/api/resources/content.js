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

/** All raw test documents. */
export async function fetchExamDocs() {
  return (await api('/exams')).exams;
}
