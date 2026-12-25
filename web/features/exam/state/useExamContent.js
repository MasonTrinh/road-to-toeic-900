'use client';

// The exam room's papers, read through the API. Each document in `exam/` is ONE complete test; there is no
// separate index. Tests are not bundled in the app or committed to git, because a bundle exposes questions and
// answers to anyone who downloads the JS.

import { fetchExamDocs } from '@/adapters/resources/content';
import { useResource } from '@/adapters/hooks/useResource';
import { isCompleteForm } from '@road-to-toeic/shared/exam/parts.js';

const SCHEMA_VERSION = 2;

/**
 * Old Firestore documents (tests built from lesson exercises, schemaVersion 1) are SKIPPED instead of breaking the
 * exam room: with a leftover old document the new tests still show. Sorted by test number (`no`).
 */
const usable = (forms) =>
  forms
    .filter((f) => f?.schemaVersion === SCHEMA_VERSION && isCompleteForm(f))
    .sort((a, b) => a.no - b.no);

/** `{ forms, loading, error, reload }`: `forms` is empty while loading and when the read failed (see `error`). */
export function useExamContent() {
  const { data, error, loading, reload } = useResource(async () => usable(await fetchExamDocs()));
  return { forms: data || [], loading, error, reload };
}
