// Changes preferences only (the schema has already refused anything else).

import { splitPatchIntoSetAndRemove } from '../../rules/customerRules.js';
import { getLearnerProfile } from './getLearnerProfile.js';

export async function updateLearnerPreferences(dependencies, learnerId, preferencesPatch) {
  await dependencies.customerRepository.mergeCustomerFields(learnerId, splitPatchIntoSetAndRemove(preferencesPatch));
  return getLearnerProfile(dependencies, learnerId);
}
