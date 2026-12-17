// "Undo" of a save: the same tombstone the app writes when a word is removed.

import { httpError } from '../../utils/httpError.js';

export async function removeWord({ wordRepository }, uid, id) {
  const removed = await wordRepository.markDeleted(uid, id, new Date().toISOString());
  if (!removed) throw httpError(404, 'This word is not saved.');
  return { removed: true, id };
}
