// The outside world the server talks to, in one object, so tests can replace it.

import { adminDb, verifyIdToken } from './integrations/firebaseAdmin.js';
import { keyRepository } from './repositories/key.repository.js';

export function realDeps() {
  return {
    verifyIdToken,
    keyRepository: keyRepository(adminDb),
  };
}
