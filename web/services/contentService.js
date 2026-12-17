'use client';

// Reads content (lessons and tests) through the API. Returns RAW data: assembling
// lessons and filtering valid tests is the job of features/, not of this file.
//
// Content is not bundled in the app or kept in git, because a bundle would expose answers,
// transcripts and tests to anyone who downloads the JS. Without the API the functions below
// return empty; on read errors too, except fetchExamDocs, which throws.

import { api, isApiConfigured } from './apiClient';

/**
 * The raw documents of one lesson: `{ day, <collection>: data, … }`, or null if
 * there are none. Only collections listed in `allowed` are taken.
 */
export async function fetchDayFiles(slug, allowed) {
  if (!isApiConfigured) return null;
  try {
    const files = await api(`/days/${encodeURIComponent(slug)}/bundle`);
    return Object.fromEntries(Object.entries(files).filter(([name]) => name === 'day' || allowed.includes(name)));
  } catch (e) {
    if (e.status !== 404) console.warn(`[content] không đọc được ${slug}:`, e.message);
    return null;
  }
}

/** Metadata of every lesson (no content), enough to build the navigation tree. */
export async function listDayMeta() {
  if (!isApiConfigured) return [];
  try {
    return (await api('/days')).days;
  } catch (e) {
    console.warn('[content] không đọc được danh sách buổi rút gọn:', e.message);
    return [];
  }
}

/** All raw test documents. Throws if the read fails, so the caller decides. */
export async function fetchExamDocs() {
  if (!isApiConfigured) return [];
  return (await api('/exams')).exams;
}
