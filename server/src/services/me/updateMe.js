// Changes preferences only (the schema has already refused anything else).

import { getMe } from './getMe.js';

export async function updateMe(deps, uid, patch) {
  await deps.customerRepository.merge(uid, patch);
  return getMe(deps, uid);
}
