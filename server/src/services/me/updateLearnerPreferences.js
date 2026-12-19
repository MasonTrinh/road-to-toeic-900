// Changes preferences only (the schema has already refused anything else).

import { splitNulls } from '../../rules/customerRules.js';
import { getMe } from './getLearnerProfile.js';

export async function updateMe(deps, uid, patch) {
  await deps.customerRepository.save(uid, splitNulls(patch));
  return getMe(deps, uid);
}
