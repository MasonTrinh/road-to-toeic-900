// The whole lesson in one answer.

import { httpError } from '../../utils/httpError.js';

/**
 * The whole lesson in one answer. A lesson is stored as one bundle document; lessons from before bundles existed
 * are still served from their old documents until they are rebuilt (once none is left, that fallback can go).
 * @param {Dependencies} dependencies - uses contentRepository
 * @param {string} daySlug - e.g. "day-3"
 * @returns {Promise<object>} `{ day, <collection>: data, … }` without build provenance; 404 "No such lesson."
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getDayBundleBySlug({ contentRepository }, daySlug) {
  const bundle = await contentRepository.readBundleDocument(daySlug);
  if (bundle) {
    const { builtAt, sourceHash, ...bundleFiles } = bundle; // build provenance, not content
    return bundleFiles;
  }
  const legacyDayFiles = await contentRepository.readLegacyDayDocuments(daySlug);
  if (!legacyDayFiles) throw httpError(404, 'No such lesson.');
  return legacyDayFiles;
}
