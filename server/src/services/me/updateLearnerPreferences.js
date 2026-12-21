// Changes preferences only (the schema has already refused anything else).

import { splitPatchIntoSetAndRemove } from '../../rules/customerRules.js';
import { getLearnerProfile } from './getLearnerProfile.js';

/**
 * Changes preferences only (the schema has already refused anything else); a field sent as null is deleted.
 * @param {Dependencies} dependencies - uses customerRepository
 * @param {string} learnerId - the learner's Firebase uid
 * @param {object} preferencesPatch - e.g. `{ lastPhase: 3, palette: null }`
 * @returns {Promise<object>} the profile after the change (getLearnerProfile)
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function updateLearnerPreferences(dependencies, learnerId, preferencesPatch) {
  await dependencies.customerRepository.mergeCustomerFields(learnerId, splitPatchIntoSetAndRemove(preferencesPatch));
  return getLearnerProfile(dependencies, learnerId);
}
