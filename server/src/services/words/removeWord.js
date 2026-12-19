// "Undo" of a save: the same tombstone the app writes when a word is removed.

import { tombstone } from '../../rules/word.rules.js';
import { httpError } from '../../utils/httpError.js';

export async function removeWord({ wordRepository }, uid, id) {
  if (!(await wordRepository.get(uid, id))) throw httpError(404, 'This word is not saved.');
  await wordRepository.update(uid, id, tombstone(new Date().toISOString()));
  return { removed: true, id };
}
