'use client';

// What the exam room reads through the API: the list of tests (no questions in it), and the one paper the learner
// opened. Tests are not bundled in the app or committed to git, because a bundle exposes questions and answers to
// anyone who downloads the JS.

import { fetchExamDoc, fetchExamSummaries } from '@/adapters/resources/content';
import { useResource } from '@/adapters/hooks/useResource';

/**
 * The list of tests.
 * @returns {{papers: object[], loading: boolean, error: ?Error, reload: () => void}} `papers` is empty while loading
 *   and when the read failed (see `error`)
 */
export function useExamList() {
  const { data, error, loading, reload } = useResource(fetchExamSummaries);
  return { papers: data || [], loading, error, reload };
}

/**
 * The full paper of the opened test. Asked for as soon as the test is opened, so it is usually there before "Take
 * full test" is pressed.
 * @param {string} paperId - e.g. "2023-test-3"; '' while no test is open (nothing is requested)
 * @returns {{form: ?object, error: ?Error, reload: () => void}} `form` is null until the paper is there
 */
export function useOpenedPaper(paperId) {
  const { data, error, reload } = useResource(() => fetchExamDoc(paperId), [paperId], { enabled: Boolean(paperId) });
  return { form: data || null, error, reload };
}
