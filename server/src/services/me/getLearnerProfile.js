// The learner's own profile and preferences. Empty object for a learner without a doc yet.

import { PREFERENCE_FIELDS, PUBLIC_FIELDS } from '../../rules/customerRules.js';

export async function getLearnerProfile({ customerRepository }, learnerId) {
  const customerDocument = (await customerRepository.readCustomerDocument(learnerId)) || {};
  return Object.fromEntries(
    [...PUBLIC_FIELDS, ...PREFERENCE_FIELDS]
      .filter((field) => field in customerDocument)
      .map((field) => [field, customerDocument[field]]),
  );
}
