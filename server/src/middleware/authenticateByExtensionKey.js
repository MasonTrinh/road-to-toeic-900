// /public/v1: the caller may send a personal key in `X-Extension-Key`.
// No key → request.caller = { learnerId: null } (may only look words up). Unknown key → 401 at once.

import { findLearnerIdByExtensionKey } from '../services/key/findLearnerIdByExtensionKey.js';
import { httpError } from '../utils/httpError.js';

export async function authenticateByExtensionKey(request) {
  const key = request.headers['x-extension-key'];
  if (!key) {
    request.caller = { learnerId: null, kind: 'anonymous' };
    return;
  }
  const learnerId = await findLearnerIdByExtensionKey(request.server.dependencies, key);
  if (!learnerId) throw httpError(401, 'Invalid key.');
  request.caller = { learnerId, kind: 'key' };
}
