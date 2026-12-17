// The whole lesson in one answer.

import { httpError } from '../../utils/httpError.js';

export async function getDayBundle({ contentRepository }, slug) {
  const files = await contentRepository.dayFiles(slug);
  if (!files) throw httpError(404, 'No such lesson.');
  return files;
}
