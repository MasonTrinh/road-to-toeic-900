// The learner's own profile and preferences. Empty object for a learner without a doc yet.

import { PREFERENCE_FIELDS, PUBLIC_FIELDS } from '../../rules/customerRules.js';

/**
 * The learner's own profile and preferences: only PUBLIC_FIELDS and PREFERENCE_FIELDS leave the server.
 * @param {Dependencies} dependencies - uses customerRepository
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<object>} the fields the learner has; `{}` for a learner without a doc yet
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getLearnerProfile({ customerRepository }, learnerId) {
  const customerDocument = (await customerRepository.readCustomerDocument(learnerId)) || {};
  return Object.fromEntries(
    [...PUBLIC_FIELDS, ...PREFERENCE_FIELDS]
      .filter((field) => field in customerDocument)
      .map((field) => [field, customerDocument[field]]),
  );
}
