// The learner's own profile and preferences. Empty object for a learner without a doc yet.

import { PREFERENCE_FIELDS, PUBLIC_FIELDS } from '../../rules/customerRules.js';

export async function getMe({ customerRepository }, uid) {
  const doc = (await customerRepository.get(uid)) || {};
  return Object.fromEntries(
    [...PUBLIC_FIELDS, ...PREFERENCE_FIELDS].filter((field) => field in doc).map((field) => [field, doc[field]]),
  );
}
