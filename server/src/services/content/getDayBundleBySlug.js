// The whole lesson in one answer.

import { httpError } from '../../utils/httpError.js';

// A lesson is stored as one bundle document. Lessons from before bundles existed are still served from their old
// documents until they are rebuilt; once none is left, the fallback below can go.
export async function getDayBundle({ contentRepository }, slug) {
  const bundle = await contentRepository.bundle(slug);
  if (bundle) {
    const { builtAt, sourceHash, ...files } = bundle; // build provenance, not content
    return files;
  }
  const legacy = await contentRepository.legacyDay(slug);
  if (!legacy) throw httpError(404, 'No such lesson.');
  return legacy;
}
