// The whole lesson in one answer.

import { httpError } from '../../utils/httpError.js';

// A lesson is stored as one bundle document. Lessons from before bundles existed are still served from their old
// documents until they are rebuilt; once none is left, the fallback below can go.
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
