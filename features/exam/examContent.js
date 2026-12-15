'use client';

// Content source for the EXAM ROOM. Separate from features/lesson/api.js because tests
// belong to no lesson, and that layer revolves around a lesson `slug`.
//
// Read from Firestore ONLY: tests are not bundled in the app or committed to git, because
// a bundle exposes questions and answers to anyone who downloads the JS.
//
// Each document in `exam/` is ONE complete test, sorted by test number (`no`). There is
// no separate test index: a test carries its own questions.

import { fetchExamDocs } from '@/services/contentService';
import { isCompleteForm } from './rules';

const SCHEMA_VERSION = 2;

/**
 * Old Firestore documents (tests built from lesson exercises, schemaVersion 1) are
 * SKIPPED instead of breaking the exam room: with a leftover old document the new
 * tests still show.
 */
const usable = (forms) =>
  forms
    .filter((f) => f?.schemaVersion === SCHEMA_VERSION && isCompleteForm(f))
    .sort((a, b) => a.no - b.no);

/** All available tests, in test-number order. */
export async function fetchExamForms() {
  try {
    return usable(await fetchExamDocs());
  } catch (e) {
    console.warn('[exam] không đọc được đề từ Firestore:', e.message);
    return [];
  }
}
